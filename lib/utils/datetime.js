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
