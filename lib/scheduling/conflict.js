import { getEventsAround } from '../services/events-service.js'
import { getUserPreferences } from '../services/ai-service.js'
import { checkForTimeConflict, findNextAvailableSlot, parseHour } from '../ai/context-builder.js'

/**
 * Checks whether [startTime, endTime) overlaps any existing event for the user.
 * On conflict, computes the next free slot (respecting work hours) as a suggestion.
 *
 * @returns {Promise<{ ok: true } | { ok: false, conflict: object, suggested_slot: object|null }>}
 */
export async function resolveConflict(userId, startTime, endTime, { excludeEventId } = {}) {
  const eventsResult = await getEventsAround(userId, 0, 30)
  let events = eventsResult.success ? eventsResult.data : []

  // When editing an event, it must not conflict with itself.
  if (excludeEventId) {
    events = events.filter((e) => e.id !== excludeEventId)
  }

  const conflict = checkForTimeConflict(startTime, endTime, events)
  if (!conflict.has_conflict) {
    return { ok: true }
  }

  const durationMinutes = Math.round((new Date(endTime) - new Date(startTime)) / 60000)
  const prefsResult = await getUserPreferences(userId)
  const prefs = prefsResult.success ? prefsResult.data : {}

  const suggested = findNextAvailableSlot(durationMinutes, events, new Date(startTime), {
    workHoursStart: parseHour(prefs.work_hours_start, 9),
    workHoursEnd: parseHour(prefs.work_hours_end, 17)
  })

  return { ok: false, conflict: conflict.conflicting_event, suggested_slot: suggested }
}
