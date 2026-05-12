import { NextResponse } from 'next/server'
import { detectIntent, shouldUseTools } from '@/lib/ai/intent-detector'
import { buildAIContext, formatContextForPrompt, checkForTimeConflict } from '@/lib/ai/context-builder'
import { createChatCompletion } from '@/lib/ai/openai-client'
import { toolDefinitions, systemPrompt } from '@/lib/ai/tool-definitions'
import { validateToolCall } from '@/lib/validators/event-validator'
import { getUpcomingEvents, createEvent, updateEvent, deleteEvent } from '@/lib/services/events-service'
import { addToQueue, findAndMarkMatchingQueueItem } from '@/lib/services/queue-service'
import {
  createOrGetSession,
  storeMessage,
  getRecentMessages,
  logAIAction,
  createActionLog,
  getUserPreferences
} from '@/lib/services/ai-service'

export async function POST(request) {
  try {
    const body = await request.json()
    const { message, userId } = body

    if (!message || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields: message and userId' },
        { status: 400 }
      )
    }

    const sessionResult = await createOrGetSession(userId)
    if (!sessionResult.success) {
      return NextResponse.json(
        { error: 'Failed to create session', details: sessionResult.error },
        { status: 500 }
      )
    }
    const session = sessionResult.data

    await storeMessage(session.id, 'user', message)

    const intentResult = await detectIntent(message)
    const { intent, confidence, entities } = intentResult

    console.log('Detected intent:', { intent, confidence, entities })

    const [eventsResult, preferencesResult] = await Promise.all([
      getUpcomingEvents(userId, 7),
      getUserPreferences(userId)
    ])

    if (!eventsResult.success) {
      return NextResponse.json(
        { error: 'Failed to fetch events', details: eventsResult.error },
        { status: 500 }
      )
    }

    const events = eventsResult.data
    const preferences = preferencesResult.success ? preferencesResult.data : {}

    const context = buildAIContext({
      events,
      userTimezone: preferences.timezone || 'UTC',
      userPreferences: preferences
    })

    const recentMessagesResult = await getRecentMessages(session.id, 10)
    const conversationHistory = recentMessagesResult.success
      ? recentMessagesResult.data.map(msg => ({
          role: msg.role,
          content: msg.content
        }))
      : []

    const messages = [
      {
        role: 'system',
        content: `${systemPrompt}\n\n${formatContextForPrompt(context)}`
      },
      ...conversationHistory,
      {
        role: 'user',
        content: message
      }
    ]

    const useTools = shouldUseTools(intent)
    const tools = useTools ? toolDefinitions : null

    const completionResult = await createChatCompletion(messages, tools, {
      model: 'gpt-4o',
      temperature: 0.7
    })

    if (!completionResult.success) {
      return NextResponse.json(
        { error: 'AI completion failed', details: completionResult.error },
        { status: 500 }
      )
    }

    const aiResponse = completionResult.data.choices[0].message
    const assistantMessage = aiResponse.content || 'I processed your request.'
    
    await storeMessage(session.id, 'assistant', assistantMessage, {
      intent,
      confidence,
      tool_calls: aiResponse.tool_calls || []
    })

    const actionsExecuted = []
    const warnings = []

    if (aiResponse.tool_calls && aiResponse.tool_calls.length > 0) {
      for (const toolCall of aiResponse.tool_calls) {
        const toolName = toolCall.function.name
        const toolArgs = JSON.parse(toolCall.function.arguments)

        console.log('Tool call:', { toolName, toolArgs })

        const validationResult = validateToolCall(toolName, toolArgs)

        if (!validationResult.success) {
          console.error('Validation failed:', validationResult.error)
          
          await logAIAction({
            session_id: session.id,
            user_message: message,
            detected_intent: intent,
            intent_confidence: confidence,
            tool_name: toolName,
            tool_arguments: toolArgs,
            validation_result: validationResult,
            status: 'validation_failed',
            error_message: validationResult.error
          })

          warnings.push(`Action "${toolName}" was rejected: ${validationResult.error}`)
          continue
        }

        const validatedArgs = validationResult.data
        let executionResult

        switch (toolName) {
          case 'create_event':
            const conflict = checkForTimeConflict(
              validatedArgs.start_time,
              validatedArgs.end_time,
              context.upcoming_events
            )

            if (conflict.has_conflict) {
              warnings.push(
                `Note: This event conflicts with "${conflict.conflicting_event.title}"`
              )
            }

            executionResult = await createEvent(userId, validatedArgs)
            
            if (executionResult.success && executionResult.data) {
              const queueResult = await findAndMarkMatchingQueueItem(
                userId,
                validatedArgs.title,
                executionResult.data.id
              )
              
              if (queueResult.success && queueResult.matched) {
                console.log('Automatically removed matching queue item:', queueResult.queueItem.title)
              }
            }
            break

          case 'update_event':
            executionResult = await updateEvent(
              userId,
              validatedArgs.event_id,
              validatedArgs
            )
            break

          case 'delete_event':
            executionResult = await deleteEvent(userId, validatedArgs.event_id)
            break

          case 'add_to_queue':
            executionResult = await addToQueue(userId, validatedArgs)
            break

          default:
            executionResult = {
              success: false,
              error: `Unknown tool: ${toolName}`
            }
        }

        const actionLog = await logAIAction({
          session_id: session.id,
          user_message: message,
          detected_intent: intent,
          intent_confidence: confidence,
          tool_name: toolName,
          tool_arguments: toolArgs,
          validation_result: validationResult,
          execution_result: executionResult,
          status: executionResult.success ? 'success' : 'execution_failed',
          error_message: executionResult.success ? null : executionResult.error
        })

        if (actionLog.success) {
          await createActionLog(actionLog.data.id, {
            step: 'execution',
            status: executionResult.success ? 'success' : 'failed',
            details: executionResult
          })
        }

        if (executionResult.success) {
          actionsExecuted.push({
            tool: toolName,
            result: executionResult.data
          })
        } else {
          warnings.push(
            `Failed to execute "${toolName}": ${executionResult.error}`
          )
        }
      }
    }

    return NextResponse.json({
      message: assistantMessage,
      actions_executed: actionsExecuted,
      warnings: warnings.length > 0 ? warnings : undefined,
      debug: {
        intent,
        confidence,
        session_id: session.id
      }
    })
  } catch (error) {
    console.error('Unexpected error in chat API:', error)
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'An unexpected error occurred. Please try again.',
        details: error.message
      },
      { status: 500 }
    )
  }
}
