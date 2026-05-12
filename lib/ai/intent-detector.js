import { classifyIntent } from './openai-client.js'

export const INTENTS = {
  CREATE_EVENT: 'CREATE_EVENT',
  MOVE_EVENT: 'MOVE_EVENT',
  DELETE_EVENT: 'DELETE_EVENT',
  QUERY_SCHEDULE: 'QUERY_SCHEDULE',
  ADD_TO_QUEUE: 'ADD_TO_QUEUE',
  UNKNOWN: 'UNKNOWN'
}

export async function detectIntent(userMessage) {
  const result = await classifyIntent(userMessage)
  
  if (!result.success) {
    console.error('Intent detection failed:', result.error)
    return result.fallback || {
      intent: INTENTS.UNKNOWN,
      confidence: 0,
      entities: {}
    }
  }
  
  const { intent, confidence, entities } = result.data
  
  if (!Object.values(INTENTS).includes(intent)) {
    console.warn(`Unknown intent returned: ${intent}`)
    return {
      intent: INTENTS.UNKNOWN,
      confidence: 0,
      entities: entities || {}
    }
  }
  
  return {
    intent,
    confidence: confidence || 0.5,
    entities: entities || {},
    raw_classification: result.data
  }
}

export function shouldUseTools(intent) {
  return [
    INTENTS.CREATE_EVENT,
    INTENTS.MOVE_EVENT,
    INTENTS.DELETE_EVENT,
    INTENTS.ADD_TO_QUEUE
  ].includes(intent)
}

export function getRelevantTools(intent) {
  const toolMapping = {
    [INTENTS.CREATE_EVENT]: ['create_event', 'add_to_queue'],
    [INTENTS.MOVE_EVENT]: ['update_event'],
    [INTENTS.DELETE_EVENT]: ['delete_event'],
    [INTENTS.ADD_TO_QUEUE]: ['add_to_queue'],
    [INTENTS.QUERY_SCHEDULE]: []
  }
  
  return toolMapping[intent] || []
}
