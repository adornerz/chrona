import { supabaseAdmin } from '../supabase/client.js'

export async function createOrGetSession(userId) {
  try {
    const { data: existingSessions, error: fetchError } = await supabaseAdmin
      .from('ai_sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)

    if (fetchError) {
      console.error('Error fetching session:', fetchError)
      return { success: false, error: fetchError.message }
    }

    if (existingSessions && existingSessions.length > 0) {
      return { success: true, data: existingSessions[0] }
    }

    const { data: newSession, error: createError } = await supabaseAdmin
      .from('ai_sessions')
      .insert({
        user_id: userId,
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (createError) {
      console.error('Error creating session:', createError)
      return { success: false, error: createError.message }
    }

    return { success: true, data: newSession }
  } catch (error) {
    console.error('Unexpected error in createOrGetSession:', error)
    return { success: false, error: error.message }
  }
}

// Archives every active session for the user so the next request starts a
// fresh, empty conversation. Non-destructive: messages and action logs stay in
// the database for auditing, they're just no longer attached to an active session.
export async function clearActiveSessions(userId) {
  try {
    const { error } = await supabaseAdmin
      .from('ai_sessions')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('status', 'active')

    if (error) {
      console.error('Error clearing sessions:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('Unexpected error in clearActiveSessions:', error)
    return { success: false, error: error.message }
  }
}

export async function storeMessage(sessionId, role, content, metadata = {}) {
  try {
    const { data, error } = await supabaseAdmin
      .from('ai_messages')
      .insert({
        session_id: sessionId,
        role,
        content,
        metadata: metadata || {},
        created_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      console.error('Error storing message:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in storeMessage:', error)
    return { success: false, error: error.message }
  }
}

export async function getRecentMessages(sessionId, limit = 10) {
  try {
    const { data, error } = await supabaseAdmin
      .from('ai_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('Error fetching messages:', error)
      return { success: false, error: error.message }
    }

    const messages = (data || []).reverse()
    return { success: true, data: messages }
  } catch (error) {
    console.error('Unexpected error in getRecentMessages:', error)
    return { success: false, error: error.message }
  }
}

export async function logAIAction(actionData) {
  try {
    const { data, error } = await supabaseAdmin
      .from('ai_actions')
      .insert({
        session_id: actionData.session_id,
        user_message: actionData.user_message,
        detected_intent: actionData.detected_intent,
        intent_confidence: actionData.intent_confidence,
        tool_name: actionData.tool_name,
        tool_arguments: actionData.tool_arguments || {},
        validation_result: actionData.validation_result || {},
        execution_result: actionData.execution_result || {},
        status: actionData.status,
        error_message: actionData.error_message || null,
        created_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      console.error('Error logging AI action:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in logAIAction:', error)
    return { success: false, error: error.message }
  }
}

export async function createActionLog(actionId, logData) {
  try {
    const { data, error } = await supabaseAdmin
      .from('ai_action_logs')
      .insert({
        action_id: actionId,
        step: logData.step,
        status: logData.status,
        details: logData.details || {},
        error_message: logData.error_message || null,
        created_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating action log:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in createActionLog:', error)
    return { success: false, error: error.message }
  }
}

export async function getUserPreferences(userId) {
  try {
    const { data, error } = await supabaseAdmin
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching user preferences:', error)
      return { success: false, error: error.message }
    }

    return {
      success: true,
      data: data || {
        work_hours_start: '09:00',
        work_hours_end: '17:00',
        default_event_duration: 60,
        timezone: 'UTC',
        preferences: {}
      }
    }
  } catch (error) {
    console.error('Unexpected error in getUserPreferences:', error)
    return { success: false, error: error.message }
  }
}

export async function updateUserPreferences(userId, updates) {
  try {
    const { data, error } = await supabaseAdmin
      .from('user_preferences')
      .upsert(
        {
          user_id: userId,
          ...updates,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single()

    if (error) {
      console.error('Error updating user preferences:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in updateUserPreferences:', error)
    return { success: false, error: error.message }
  }
}
