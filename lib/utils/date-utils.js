export function parseRelativeDate(input, referenceDate = new Date()) {
  const lowerInput = input.toLowerCase()
  const ref = new Date(referenceDate)

  if (lowerInput.includes('tomorrow')) {
    const tomorrow = new Date(ref)
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow
  }

  if (lowerInput.includes('today')) {
    return new Date(ref)
  }

  if (lowerInput.includes('next week')) {
    const nextWeek = new Date(ref)
    nextWeek.setDate(nextWeek.getDate() + 7)
    return nextWeek
  }

  const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  for (let i = 0; i < daysOfWeek.length; i++) {
    if (lowerInput.includes(daysOfWeek[i])) {
      const targetDay = i
      const currentDay = ref.getDay()
      let daysToAdd = targetDay - currentDay
      
      if (daysToAdd <= 0) {
        daysToAdd += 7
      }
      
      const result = new Date(ref)
      result.setDate(result.getDate() + daysToAdd)
      return result
    }
  }

  return null
}

export function parseTime(timeString) {
  const patterns = [
    /(\d{1,2}):(\d{2})\s*(am|pm)?/i,
    /(\d{1,2})\s*(am|pm)/i,
  ]

  for (const pattern of patterns) {
    const match = timeString.match(pattern)
    if (match) {
      let hours = parseInt(match[1])
      const minutes = match[2] ? parseInt(match[2]) : 0
      const meridiem = match[3] || match[2]

      if (meridiem) {
        const isPM = meridiem.toLowerCase() === 'pm'
        if (isPM && hours !== 12) {
          hours += 12
        } else if (!isPM && hours === 12) {
          hours = 0
        }
      }

      return { hours, minutes }
    }
  }

  return null
}

export function combineDateAndTime(date, time) {
  const result = new Date(date)
  result.setHours(time.hours, time.minutes, 0, 0)
  return result
}

export function addMinutes(date, minutes) {
  const result = new Date(date)
  result.setMinutes(result.getMinutes() + minutes)
  return result
}

export function formatDuration(minutes) {
  if (minutes < 60) {
    return `${minutes}min`
  }
  
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  
  if (remainingMinutes === 0) {
    return `${hours}h`
  }
  
  return `${hours}h ${remainingMinutes}min`
}

export function isValidISODate(dateString) {
  try {
    const date = new Date(dateString)
    return !isNaN(date.getTime()) && dateString === date.toISOString()
  } catch {
    return false
  }
}

export function getStartOfDay(date) {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

export function getEndOfDay(date) {
  const result = new Date(date)
  result.setHours(23, 59, 59, 999)
  return result
}

export function isSameDay(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  )
}

export function formatDateForDisplay(date, timezone = 'UTC') {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(new Date(date))
  } catch {
    return new Date(date).toISOString()
  }
}
