import { NextResponse } from 'next/server'
import { buildAIContext, formatContextForPrompt, checkForTimeConflict, findNextAvailableSlot, parseHour } from '@/lib/ai/context-builder'
import { createChatCompletion } from '@/lib/ai/openai-client'
import { toolDefinitions, systemPrompt } from '@/lib/ai/tool-definitions'
import { validateToolCall } from '@/lib/validators/event-validator'
import { getEventsAround, createEvent, updateEvent, deleteEvent, getEventById } from '@/lib/services/events-service'
import { addToQueue, findAndMarkMatchingQueueItem } from '@/lib/services/queue-service'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { rateLimit } from '@/lib/utils/rate-limit'
import { zonedTimeToUtc } from '@/lib/utils/datetime'
import {
  createOrGetSession,
  storeMessage,
  getRecentMessages,
  logAIAction,
  createActionLog,
  getUserPreferences
} from '@/lib/services/ai-service'

// Maps the tool the model chose to the intent we log in ai_actions, so the audit
// trail stays populated now that the separate classification call is gone.
const TOOL_INTENT = {
  create_event: 'CREATE_EVENT',
  update_event: 'MOVE_EVENT',
  delete_event: 'DELETE_EVENT',
  add_to_queue: 'ADD_TO_QUEUE'
}

export async function POST(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const userId = auth.userId

    const limit = rateLimit(`chat:${userId}`, { limit: 20, windowMs: 60_000 })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down and try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    const body = await request.json()
    const { message } = body
    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Missing required field: message' }, { status: 400 })
    }
    // The client sends its real IANA timezone so we can convert the model's
    // local wall-clock times to UTC deterministically (instead of trusting the
    // model to do timezone math). Falls back to the stored preference, then UTC.
    const requestTimezone = typeof body.timezone === 'string' && body.timezone ? body.timezone : null

    const sessionResult = await createOrGetSession(userId)
    if (!sessionResult.success) {
      return NextResponse.json({ error: 'Failed to start a session' }, { status: 500 })
    }
    const session = sessionResult.data

    await storeMessage(session.id, 'user', message)

    const [eventsResult, preferencesResult] = await Promise.all([
      getEventsAround(userId, 0, 30),
      getUserPreferences(userId)
    ])

    const events = eventsResult.success ? eventsResult.data : []
    const preferences = preferencesResult.success ? preferencesResult.data : {}
    const userTimezone = requestTimezone || preferences.timezone || 'UTC'

    const context = buildAIContext({
      events,
      userTimezone,
      userPreferences: preferences
    })

    const recentMessagesResult = await getRecentMessages(session.id, 10)
    const conversationHistory = recentMessagesResult.success
      ? recentMessagesResult.data.map((msg) => ({ role: msg.role, content: msg.content }))
      : []

    const messages = [
      { role: 'system', content: `${systemPrompt}\n\n${formatContextForPrompt(context)}` },
      ...conversationHistory,
      { role: 'user', content: message }
    ]

    // Single completion handles both "what does the user want" and "do it" via tool calling.
    const completionResult = await createChatCompletion(messages, toolDefinitions, {
      model: 'gpt-4o',
      temperature: 0.7
    })

    if (!completionResult.success) {
      return NextResponse.json({ error: 'The assistant is unavailable right now. Please try again.' }, { status: 502 })
    }

    const aiResponse = completionResult.data.choices[0].message
    const toolCalls = aiResponse.tool_calls || []
    const assistantMessage = aiResponse.content || (toolCalls.length ? 'Done.' : 'I processed your request.')

    // Derive the logged intent from the first tool the model picked.
    const intent = toolCalls.length ? (TOOL_INTENT[toolCalls[0].function.name] || 'UNKNOWN') : 'QUERY_SCHEDULE'
    const confidence = toolCalls.length ? 1 : 0.6

    const actionsExecuted = []
    const warnings = []

    for (const toolCall of toolCalls) {
      const toolName = toolCall.function.name
      let toolArgs
      try {
        toolArgs = JSON.parse(toolCall.function.arguments)
      } catch {
        warnings.push(`Action "${toolName}" had malformed arguments and was skipped.`)
        continue
      }

      // The model emits local wall-clock times in the user's timezone; convert
      // each to a UTC instant here so storage and display stay consistent.
      for (const field of ['start_time', 'end_time', 'suggested_time']) {
        if (typeof toolArgs[field] === 'string' && toolArgs[field]) {
          const utc = zonedTimeToUtc(toolArgs[field], userTimezone)
          if (utc) toolArgs[field] = utc
        }
      }

      const validationResult = validateToolCall(toolName, toolArgs)
      if (!validationResult.success) {
        await logAIAction({
          session_id: session.id,
          user_message: message,
          detected_intent: TOOL_INTENT[toolName] || intent,
          intent_confidence: confidence,
          tool_name: toolName,
          tool_arguments: toolArgs,
          validation_result: validationResult,
          status: 'validation_failed',
          error_message: validationResult.error
        })
        warnings.push(`I couldn't complete "${toolName.replace(/_/g, ' ')}": ${validationResult.error}`)
        continue
      }

      const validatedArgs = validationResult.data
      let executionResult

      switch (toolName) {
        case 'create_event': {
          const conflict = checkForTimeConflict(validatedArgs.start_time, validatedArgs.end_time, context.upcoming_events)
          if (conflict.has_conflict) {
            const suggested = findNextAvailableSlot(
              Math.round((new Date(validatedArgs.end_time) - new Date(validatedArgs.start_time)) / 60000),
              context.upcoming_events,
              new Date(validatedArgs.start_time),
              {
                workHoursStart: parseHour(preferences.work_hours_start, 9),
                workHoursEnd: parseHour(preferences.work_hours_end, 17)
              }
            )
            executionResult = {
              success: false,
              error: 'conflict',
              conflict: conflict.conflicting_event,
              suggested_slot: suggested
            }
            const suggestText = suggested
              ? ` The next free slot is ${new Date(suggested.start_time).toLocaleString()}.`
              : ''
            warnings.push(`"${validatedArgs.title}" overlaps "${conflict.conflicting_event.title}", so I didn't book it.${suggestText}`)
            break
          }
          executionResult = await createEvent(userId, validatedArgs)
          if (executionResult.success && executionResult.data) {
            await findAndMarkMatchingQueueItem(userId, validatedArgs.title, executionResult.data.id)
          }
          break
        }
        case 'update_event':
          executionResult = await updateEvent(userId, validatedArgs.event_id, (({ event_id, ...rest }) => rest)(validatedArgs))
          break
        case 'delete_event': {
          // Capture the event first so the UI can show what was removed.
          const existing = await getEventById(userId, validatedArgs.event_id)
          executionResult = await deleteEvent(userId, validatedArgs.event_id)
          if (executionResult.success) {
            executionResult = {
              ...executionResult,
              data: existing.success && existing.data ? existing.data : { id: validatedArgs.event_id }
            }
          }
          break
        }
        case 'add_to_queue':
          executionResult = await addToQueue(userId, validatedArgs)
          break
        default:
          executionResult = { success: false, error: `Unknown tool: ${toolName}` }
      }

      const actionLog = await logAIAction({
        session_id: session.id,
        user_message: message,
        detected_intent: TOOL_INTENT[toolName] || intent,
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
        actionsExecuted.push({ tool: toolName, result: executionResult.data })
      } else if (executionResult.error !== 'conflict') {
        warnings.push(`I couldn't complete "${toolName.replace(/_/g, ' ')}".`)
      }
    }

    // Persist the assistant turn AFTER executing tools so the action cards and
    // warnings are stored alongside the message. This is what lets the cards
    // reappear when the conversation is reloaded from history.
    await storeMessage(session.id, 'assistant', assistantMessage, {
      intent,
      tool_calls: toolCalls,
      actions: actionsExecuted,
      warnings
    })

    return NextResponse.json({
      message: assistantMessage,
      actions_executed: actionsExecuted,
      warnings: warnings.length > 0 ? warnings : undefined,
      debug: { intent, confidence, session_id: session.id }
    })
  } catch (error) {
    console.error('Unexpected error in chat API:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
