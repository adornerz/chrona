import OpenAI, { toFile } from 'openai'

if (!process.env.OPENAI_API_KEY) {
  throw new Error('Missing OPENAI_API_KEY environment variable')
}

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

export async function createChatCompletion(messages, tools = null, options = {}) {
  const params = {
    model: options.model || 'gpt-4o',
    messages,
    temperature: options.temperature || 0.7,
    max_tokens: options.max_tokens || 1000,
    ...options
  }

  if (tools && tools.length > 0) {
    params.tools = tools
    params.tool_choice = options.tool_choice || 'auto'
  }

  try {
    const response = await openai.chat.completions.create(params)
    return {
      success: true,
      data: response
    }
  } catch (error) {
    console.error('OpenAI API error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

export async function transcribeAudio(buffer, filename, mimeType) {
  try {
    const file = await toFile(buffer, filename || 'audio.webm', { type: mimeType || 'audio/webm' })
    const result = await openai.audio.transcriptions.create({
      file,
      model: 'gpt-4o-mini-transcribe'
    })
    return { success: true, text: (result.text || '').trim() }
  } catch (error) {
    console.error('Transcription error:', error)
    // Fall back to the classic Whisper model if the newer one is unavailable.
    try {
      const file = await toFile(buffer, filename || 'audio.webm', { type: mimeType || 'audio/webm' })
      const result = await openai.audio.transcriptions.create({ file, model: 'whisper-1' })
      return { success: true, text: (result.text || '').trim() }
    } catch (fallbackError) {
      console.error('Transcription fallback error:', fallbackError)
      return { success: false, error: fallbackError.message }
    }
  }
}

export async function classifyIntent(userMessage) {
  const messages = [
    {
      role: 'system',
      content: `You are an intent classifier for a calendar scheduling assistant. 
Analyze the user's message and classify it into one of these categories:

- CREATE_EVENT: User wants to schedule/add a new event
- MOVE_EVENT: User wants to reschedule or move an existing event
- DELETE_EVENT: User wants to cancel or delete an event
- QUERY_SCHEDULE: User is asking about their schedule, availability, or what's coming up
- ADD_TO_QUEUE: User wants to do something but hasn't specified when
- UNKNOWN: Cannot determine intent

Respond with JSON only:
{
  "intent": "CREATE_EVENT",
  "confidence": 0.95,
  "entities": {
    "time_mentioned": true,
    "event_title": "meeting",
    "duration_mentioned": false
  }
}`
    },
    {
      role: 'user',
      content: userMessage
    }
  ]

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.3,
      response_format: { type: 'json_object' }
    })

    const result = JSON.parse(response.choices[0].message.content)
    
    return {
      success: true,
      data: result
    }
  } catch (error) {
    console.error('Intent classification error:', error)
    return {
      success: false,
      error: error.message,
      fallback: {
        intent: 'UNKNOWN',
        confidence: 0,
        entities: {}
      }
    }
  }
}
