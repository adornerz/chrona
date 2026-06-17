/** Converts an ISO/UTC timestamp to a value usable by <input type="datetime-local"> (local time). */
export function toLocalInput(iso) {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Converts a datetime-local value (local time) back to an ISO/UTC string. */
export function fromLocalInput(value) {
  if (!value) return ""
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ""
  return d.toISOString()
}

/**
 * Returns the offset (in ms) between the given instant's wall-clock time in
 * `timeZone` and UTC, i.e. localWallClock - utc. DST-aware.
 */
function zoneOffsetMs(instant, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  const parts = {}
  for (const p of dtf.formatToParts(instant)) parts[p.type] = p.value
  const hour = parts.hour === '24' ? 0 : Number(parts.hour)
  const asUTC = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    hour,
    Number(parts.minute),
    Number(parts.second)
  )
  return asUTC - instant.getTime()
}

/**
 * Interprets a naive wall-clock datetime string (e.g. "2026-06-17T21:00:00")
 * as local time in `timeZone` and returns the corresponding UTC ISO string.
 * Any trailing "Z"/offset in the input is ignored — only the wall-clock
 * components matter. DST-safe. Returns "" on invalid input.
 */
export function zonedTimeToUtc(value, timeZone = 'UTC') {
  if (!value) return ""
  // Strip a trailing Z or numeric offset so we keep just the wall-clock time.
  const naive = String(value).replace(/(Z|[+-]\d{2}:?\d{2})$/, "")
  // Treat the wall-clock components as if they were UTC to get a provisional instant.
  const provisional = new Date(naive + "Z")
  if (Number.isNaN(provisional.getTime())) return ""
  // The true instant is provisional minus the zone's offset at that wall time.
  let offset = zoneOffsetMs(provisional, timeZone)
  let utc = new Date(provisional.getTime() - offset)
  // Refine once to settle DST boundaries where the offset shifts.
  const refined = zoneOffsetMs(utc, timeZone)
  if (refined !== offset) utc = new Date(provisional.getTime() - refined)
  return utc.toISOString()
}

/** Adds minutes to an ISO timestamp and returns a new ISO string. */
export function addMinutesIso(iso, minutes) {
  return new Date(new Date(iso).getTime() + minutes * 60000).toISOString()
}

/** Human-friendly date+time, e.g. "Mon, Jun 16, 2:00 PM". */
export function formatNice(iso) {
  if (!iso) return ""
  return new Date(iso).toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  })
}
