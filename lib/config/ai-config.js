export const AI_CONFIG = {
  models: {
    intent_classification: 'gpt-4o-mini',
    chat_completion: 'gpt-4o',
    fallback: 'gpt-4o-mini'
  },

  parameters: {
    intent_temperature: 0.3,
    chat_temperature: 0.7,
    max_tokens: 1000,
    max_conversation_history: 10
  },

  timeouts: {
    intent_detection: 10000,
    chat_completion: 30000,
    database_query: 5000
  },

  context: {
    days_ahead: 7,
    max_events_in_context: 20,
    include_past_events: false
  },

  validation: {
    max_title_length: 200,
    max_description_length: 1000,
    max_location_length: 200,
    max_notes_length: 1000,
    max_event_duration_hours: 24,
    max_queue_duration_hours: 8,
    min_event_duration_minutes: 1
  },

  rate_limits: {
    requests_per_minute: 20,
    requests_per_hour: 100,
    requests_per_day: 1000
  },

  logging: {
    log_all_actions: true,
    log_context: true,
    log_tool_calls: true,
    log_validation_failures: true,
    log_execution_failures: true,
    retention_days: 90
  },

  features: {
    conflict_detection: true,
    auto_duration_suggestion: true,
    queue_suggestions: true,
    time_parsing: true
  },

  prompts: {
    conflict_warning_template: 'Note: This event conflicts with "{event_title}"',
    validation_failure_message: 'I encountered an issue processing your request. Could you provide more details?',
    execution_failure_message: 'I had trouble completing that action. Please try again.',
    fallback_message: 'I\'m not sure I understood that. Could you rephrase?'
  }
}

export function getModelForTask(task) {
  return AI_CONFIG.models[task] || AI_CONFIG.models.fallback
}

export function getTemperatureForTask(task) {
  const temperatureMap = {
    intent_classification: AI_CONFIG.parameters.intent_temperature,
    chat_completion: AI_CONFIG.parameters.chat_temperature
  }
  return temperatureMap[task] || 0.7
}

export function shouldLogAction(actionType) {
  return AI_CONFIG.logging[`log_${actionType}`] ?? true
}

export function isFeatureEnabled(feature) {
  return AI_CONFIG.features[feature] ?? false
}

export function getValidationLimit(field) {
  return AI_CONFIG.validation[field]
}

export function getRateLimit(period) {
  return AI_CONFIG.rate_limits[`requests_per_${period}`]
}
