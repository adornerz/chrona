import { supabaseAdmin } from '../supabase/client.js'
import { checkSupabaseAdmin } from '../utils/supabase-admin-check.js'

export async function getUpcomingEvents(userId, daysAhead = 7) {
  try {
    const client = checkSupabaseAdmin()
    const now = new Date()
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + daysAhead)

    const { data, error } = await client
      .from('events')
      .select('*')
      .eq('user_id', userId)
      .gte('start_time', now.toISOString())
      .lte('start_time', futureDate.toISOString())
      .order('start_time', { ascending: true })

    if (error) {
      console.error('Error fetching events:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error('Unexpected error in getUpcomingEvents:', error)
    return { success: false, error: error.message }
  }
}

export async function getEventsAround(userId, pastDays = 1, futureDays = 30) {
  const start = new Date()
  start.setDate(start.getDate() - pastDays)
  const end = new Date()
  end.setDate(end.getDate() + futureDays)
  return getAllEventsInRange(userId, start.toISOString(), end.toISOString())
}

export async function getAllEventsInRange(userId, startDate, endDate) {
  try {
    const { data, error } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('user_id', userId)
      .gte('start_time', startDate)
      .lte('start_time', endDate)
      .order('start_time', { ascending: true })

    if (error) {
      console.error('Error fetching events in range:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error('Unexpected error in getAllEventsInRange:', error)
    return { success: false, error: error.message }
  }
}

export async function createEvent(userId, eventData) {
  try {
    const { data, error } = await supabaseAdmin
      .from('events')
      .insert({
        user_id: userId,
        title: eventData.title,
        start_time: eventData.start_time,
        end_time: eventData.end_time,
        description: eventData.description || null,
        location: eventData.location || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating event:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in createEvent:', error)
    return { success: false, error: error.message }
  }
}

export async function updateEvent(userId, eventId, updates) {
  try {
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    }

    const { data, error } = await supabaseAdmin
      .from('events')
      .update(updateData)
      .eq('id', eventId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      console.error('Error updating event:', error)
      return { success: false, error: error.message }
    }

    if (!data) {
      return { success: false, error: 'Event not found or access denied' }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in updateEvent:', error)
    return { success: false, error: error.message }
  }
}

export async function deleteEvent(userId, eventId) {
  try {
    const { error } = await supabaseAdmin
      .from('events')
      .delete()
      .eq('id', eventId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error deleting event:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('Unexpected error in deleteEvent:', error)
    return { success: false, error: error.message }
  }
}

export async function getEventById(userId, eventId) {
  try {
    const { data, error } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('id', eventId)
      .eq('user_id', userId)
      .single()

    if (error) {
      console.error('Error fetching event:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error('Unexpected error in getEventById:', error)
    return { success: false, error: error.message }
  }
}
