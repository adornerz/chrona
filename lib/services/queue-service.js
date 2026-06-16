import { supabaseAdmin } from '../supabase/client.js'

export async function addToQueue(userId, queueData) {
  try {
    const { data, error } = await supabaseAdmin
      .from('queue_items')
      .insert({
        user_id: userId,
        title: queueData.title,
        duration_minutes: queueData.duration_minutes,
        priority: queueData.priority,
        notes: queueData.notes || null,
        suggested_time: queueData.suggested_time || null,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      console.error('Error adding to queue:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in addToQueue:', error)
    return { success: false, error: error.message }
  }
}

export async function getQueueItems(userId) {
  try {
    const { data, error } = await supabaseAdmin
      .from('queue_items')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Error fetching queue items:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error('Unexpected error in getQueueItems:', error)
    return { success: false, error: error.message }
  }
}

export async function updateQueueItem(userId, queueId, updates) {
  try {
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    }

    const { data, error } = await supabaseAdmin
      .from('queue_items')
      .update(updateData)
      .eq('id', queueId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      console.error('Error updating queue item:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in updateQueueItem:', error)
    return { success: false, error: error.message }
  }
}

export async function deleteQueueItem(userId, queueId) {
  try {
    const { error } = await supabaseAdmin
      .from('queue_items')
      .delete()
      .eq('id', queueId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error deleting queue item:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('Unexpected error in deleteQueueItem:', error)
    return { success: false, error: error.message }
  }
}

export async function markQueueItemScheduled(userId, queueId, eventId) {
  try {
    const { data, error } = await supabaseAdmin
      .from('queue_items')
      .update({
        status: 'scheduled',
        scheduled_event_id: eventId,
        updated_at: new Date().toISOString()
      })
      .eq('id', queueId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      console.error('Error marking queue item as scheduled:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in markQueueItemScheduled:', error)
    return { success: false, error: error.message }
  }
}

export async function findAndMarkMatchingQueueItem(userId, eventTitle, eventId) {
  try {
    const { data: queueItems, error: fetchError } = await supabaseAdmin
      .from('queue_items')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })

    if (fetchError) {
      console.error('Error finding queue item:', fetchError)
      return { success: false, error: fetchError.message }
    }

    if (!queueItems || queueItems.length === 0) {
      return { success: true, matched: false }
    }

    // Only auto-resolve on a confident title match to avoid silently marking
    // unrelated items as scheduled: exact (normalized) equality, or one title
    // fully contains the other and the shorter title is meaningfully long.
    const normalize = (s) => (s || '').trim().toLowerCase()
    const target = normalize(eventTitle)
    const queueItem = queueItems.find((item) => {
      const t = normalize(item.title)
      if (!t || !target) return false
      if (t === target) return true
      const [shorter, longer] = t.length <= target.length ? [t, target] : [target, t]
      return shorter.length >= 4 && longer.includes(shorter)
    })

    if (!queueItem) {
      return { success: true, matched: false }
    }

    const { error: updateError } = await supabaseAdmin
      .from('queue_items')
      .update({
        status: 'scheduled',
        scheduled_event_id: eventId,
        updated_at: new Date().toISOString()
      })
      .eq('id', queueItem.id)

    if (updateError) {
      console.error('Error updating queue item:', updateError)
      return { success: false, error: updateError.message }
    }

    return { success: true, matched: true, queueItem }
  } catch (error) {
    console.error('Unexpected error in findAndMarkMatchingQueueItem:', error)
    return { success: false, error: error.message }
  }
}
