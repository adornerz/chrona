export function buildAIContext(data) {
  const { events = [], userTimezone = 'UTC', userPreferences = {} } = data
  
  const now = new Date()
  const currentTime = now.toISOString()
  
  const upcomingEvents = events
    .filter(event => new Date(event.start_time) >= now)
    .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
    .slice(0, 20)
    .map(event => ({
      id: event.id,
      title: event.title,
      start: event.start_time,
      end: event.end_time,
      location: event.location || null
    }))

  const eventsSummary = upcomingEvents.length > 0
    ? upcomingEvents.map(e => {
        const start = new Date(e.start)
        const end = new Date(e.end)
        const duration = Math.round((end - start) / 60000)
        return `- [id: ${e.id}] ${e.title} on ${formatDateTime(start, userTimezone)} for ${duration}min`
      }).join('\n')
    : 'No upcoming events in the next 7 days'

  const conflicts = detectConflicts(upcomingEvents)
  
  return {
    current_time: currentTime,
    timezone: userTimezone,
    user_preferences: {
      work_hours_start: userPreferences.work_hours_start || '09:00',
      work_hours_end: userPreferences.work_hours_end || '17:00',
      default_event_duration: userPreferences.default_event_duration || 60
    },
    schedule_summary: eventsSummary,
    upcoming_events: upcomingEvents,
    has_conflicts: conflicts.length > 0,
    conflicts: conflicts
  }
}

export function formatContextForPrompt(context) {
  return `
CURRENT CONTEXT:
- Current time: ${context.current_time}
- User timezone: ${context.timezone}
- Work hours: ${context.user_preferences.work_hours_start}–${context.user_preferences.work_hours_end}
- Default event duration: ${context.user_preferences.default_event_duration} minutes

UPCOMING SCHEDULE (each event is prefixed with its [id:] — use that exact id for update_event / delete_event):
${context.schedule_summary}

${context.has_conflicts ? `⚠️ DETECTED CONFLICTS:\n${context.conflicts.map(c => `- ${c}`).join('\n')}` : ''}

Remember: When suggesting times, avoid conflicts with existing events. To modify or remove an event you MUST reference its exact id from the list above; if the event the user means is not in the list, ask them to clarify rather than guessing an id.
`.trim()
}

function detectConflicts(events) {
  const conflicts = []
  
  for (let i = 0; i < events.length - 1; i++) {
    const current = events[i]
    const next = events[i + 1]
    
    const currentEnd = new Date(current.end)
    const nextStart = new Date(next.start)
    
    if (currentEnd > nextStart) {
      conflicts.push(
        `"${current.title}" (ends ${currentEnd.toISOString()}) overlaps with "${next.title}" (starts ${nextStart.toISOString()})`
      )
    }
  }
  
  return conflicts
}

function formatDateTime(date, timezone) {
  try {
    return date.toLocaleString('en-US', {
      timeZone: timezone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
  } catch {
    return date.toISOString()
  }
}

export function checkForTimeConflict(newStart, newEnd, existingEvents) {
  const newStartTime = new Date(newStart)
  const newEndTime = new Date(newEnd)

  for (const event of existingEvents) {
    // Accept both context-shaped ({start,end}) and DB-shaped ({start_time,end_time}) events.
    const existingStart = new Date(event.start ?? event.start_time)
    const existingEnd = new Date(event.end ?? event.end_time)

    const hasConflict = newStartTime < existingEnd && newEndTime > existingStart

    if (hasConflict) {
      return {
        has_conflict: true,
        conflicting_event: event
      }
    }
  }

  return { has_conflict: false }
}

/**
 * Finds the next conflict-free slot of `durationMinutes`, scanning forward from
 * `fromTime` in 15-minute increments and preferring slots inside work hours.
 * Returns ISO start/end strings, or null if nothing is found within `horizonDays`.
 */
export function findNextAvailableSlot(durationMinutes, existingEvents, fromTime = new Date(), options = {}) {
  const { workHoursStart = 9, workHoursEnd = 17, stepMinutes = 15, horizonDays = 14 } = options

  const durationMs = durationMinutes * 60 * 1000
  const stepMs = stepMinutes * 60 * 1000
  const horizonMs = horizonDays * 24 * 60 * 60 * 1000

  // Round the starting point up to the next step boundary.
  let cursor = new Date(Math.ceil(new Date(fromTime).getTime() / stepMs) * stepMs)
  const deadline = new Date(cursor.getTime() + horizonMs)

  while (cursor < deadline) {
    const hour = cursor.getHours()
    const slotEnd = new Date(cursor.getTime() + durationMs)

    const withinWorkHours = hour >= workHoursStart && slotEnd.getHours() <= workHoursEnd && slotEnd.getDate() === cursor.getDate()

    if (withinWorkHours) {
      const { has_conflict } = checkForTimeConflict(cursor.toISOString(), slotEnd.toISOString(), existingEvents)
      if (!has_conflict) {
        return { start_time: cursor.toISOString(), end_time: slotEnd.toISOString() }
      }
    }

    cursor = new Date(cursor.getTime() + stepMs)
  }

  return null
}

/** Parses a 'HH:MM' work-hours string into an integer hour (defaults to fallback). */
export function parseHour(value, fallback) {
  if (typeof value !== 'string') return fallback
  const hour = parseInt(value.split(':')[0], 10)
  return Number.isFinite(hour) ? hour : fallback
}
