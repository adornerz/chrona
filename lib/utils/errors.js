export class ChronaError extends Error {
  constructor(message, code, details = {}) {
    super(message)
    this.name = 'ChronaError'
    this.code = code
    this.details = details
  }
}

export class ValidationError extends ChronaError {
  constructor(message, details = {}) {
    super(message, 'VALIDATION_ERROR', details)
    this.name = 'ValidationError'
  }
}

export class DatabaseError extends ChronaError {
  constructor(message, details = {}) {
    super(message, 'DATABASE_ERROR', details)
    this.name = 'DatabaseError'
  }
}

export class AIError extends ChronaError {
  constructor(message, details = {}) {
    super(message, 'AI_ERROR', details)
    this.name = 'AIError'
  }
}

export class AuthenticationError extends ChronaError {
  constructor(message, details = {}) {
    super(message, 'AUTH_ERROR', details)
    this.name = 'AuthenticationError'
  }
}

export function handleAPIError(error) {
  if (error instanceof ValidationError) {
    return {
      status: 400,
      body: {
        error: 'Validation failed',
        message: error.message,
        code: error.code,
        details: error.details
      }
    }
  }

  if (error instanceof AuthenticationError) {
    return {
      status: 401,
      body: {
        error: 'Authentication failed',
        message: error.message,
        code: error.code
      }
    }
  }

  if (error instanceof DatabaseError) {
    return {
      status: 503,
      body: {
        error: 'Database error',
        message: 'A database error occurred. Please try again.',
        code: error.code
      }
    }
  }

  if (error instanceof AIError) {
    return {
      status: 503,
      body: {
        error: 'AI service error',
        message: 'The AI service is currently unavailable. Please try again.',
        code: error.code
      }
    }
  }

  console.error('Unhandled error:', error)

  return {
    status: 500,
    body: {
      error: 'Internal server error',
      message: 'An unexpected error occurred. Please try again.',
      code: 'INTERNAL_ERROR'
    }
  }
}

export function logError(error, context = {}) {
  const errorLog = {
    timestamp: new Date().toISOString(),
    name: error.name,
    message: error.message,
    code: error.code,
    stack: error.stack,
    context
  }

  console.error('Error Log:', JSON.stringify(errorLog, null, 2))

  return errorLog
}

export function isSafeToRetry(error) {
  const retryableCodes = [
    'ECONNRESET',
    'ETIMEDOUT',
    'ENOTFOUND',
    'DATABASE_ERROR'
  ]

  return retryableCodes.includes(error.code) || error.code?.startsWith('5')
}

export function sanitizeErrorForClient(error) {
  const safeError = {
    message: 'An error occurred',
    code: 'UNKNOWN_ERROR'
  }

  if (error instanceof ChronaError) {
    safeError.message = error.message
    safeError.code = error.code
  }

  return safeError
}
