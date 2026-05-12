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
        return `- ${e.title} on ${formatDateTime(start, userTimezone)} for ${duration}min`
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
- Default event duration: ${context.user_preferences.default_event_duration} minutes

UPCOMING SCHEDULE:
${context.schedule_summary}

${context.has_conflicts ? `⚠️ DETECTED CONFLICTS:\n${context.conflicts.map(c => `- ${c}`).join('\n')}` : ''}

Remember: When suggesting times, avoid conflicts with existing events.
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
    const existingStart = new Date(event.start)
    const existingEnd = new Date(event.end)
    
    const hasConflict = (
      (newStartTime >= existingStart && newStartTime < existingEnd) ||
      (newEndTime > existingStart && newEndTime <= existingEnd) ||
      (newStartTime <= existingStart && newEndTime >= existingEnd)
    )
    
    if (hasConflict) {
      return {
        has_conflict: true,
        conflicting_event: event
      }
    }
  }
  
  return { has_conflict: false }
}
