"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { NavHeader } from "@/components/layout/nav-header"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { useUser } from "@/lib/hooks/use-user"
import { ChevronLeft, ChevronRight, Loader2, AlertCircle } from "lucide-react"

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const hours = Array.from({ length: 24 }, (_, i) => i)

const eventColors = [
  "bg-blue-500",
  "bg-purple-500", 
  "bg-green-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-cyan-500",
  "bg-yellow-500",
  "bg-red-500"
]

function getColorForEvent(index) {
  return eventColors[index % eventColors.length]
}

function getStartOfWeek(date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day
  return new Date(d.setDate(diff))
}

function formatWeekRange(weekStart) {
  const start = new Date(weekStart)
  const end = new Date(weekStart)
  end.setDate(end.getDate() + 6)
  
  const options = { month: 'short', day: 'numeric' }
  return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}, ${start.getFullYear()}`
}

function getDayOfWeek(date, offset) {
  const d = new Date(date)
  d.setDate(d.getDate() + offset)
  return d.getDate()
}

function isToday(weekStart, dayOffset) {
  const checkDate = new Date(weekStart)
  checkDate.setDate(checkDate.getDate() + dayOffset)
  const today = new Date()
  return checkDate.toDateString() === today.toDateString()
}

export default function SchedulePage() {
  const { userId, isLoading: isUserLoading } = useUser()
  const [events, setEvents] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [weekStart, setWeekStart] = useState(() => getStartOfWeek(new Date()))

  useEffect(() => {
    if (!userId) return

    async function fetchEvents() {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/events?userId=${userId}&days=30`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to fetch events')
        }

        setEvents(data.events || [])
      } catch (err) {
        console.error('Failed to fetch events:', err)
        setError(err.message)
      } finally {
        setIsLoading(false)
      }
    }

    fetchEvents()

    const handleRefresh = () => fetchEvents()
    window.addEventListener('chrona-refresh', handleRefresh)
    return () => window.removeEventListener('chrona-refresh', handleRefresh)
  }, [userId])

  const goToPreviousWeek = () => {
    const newStart = new Date(weekStart)
    newStart.setDate(newStart.getDate() - 7)
    setWeekStart(newStart)
  }

  const goToNextWeek = () => {
    const newStart = new Date(weekStart)
    newStart.setDate(newStart.getDate() + 7)
    setWeekStart(newStart)
  }

  const goToToday = () => {
    setWeekStart(getStartOfWeek(new Date()))
  }

  const getEventsForDay = (dayOffset) => {
    const targetDate = new Date(weekStart)
    targetDate.setDate(targetDate.getDate() + dayOffset)
    targetDate.setHours(0, 0, 0, 0)
    
    const nextDay = new Date(targetDate)
    nextDay.setDate(nextDay.getDate() + 1)

    return events.filter(event => {
      const eventDate = new Date(event.start_time)
      return eventDate >= targetDate && eventDate < nextDay
    }).map((event, index) => ({
      ...event,
      color: getColorForEvent(index)
    }))
  }

  const getEventPosition = (event) => {
    const start = new Date(event.start_time)
    const end = new Date(event.end_time)
    
    const startHour = start.getHours()
    const startMinute = start.getMinutes()
    const topOffset = (startHour - 6) * 64 + (startMinute / 60) * 64
    
    const duration = (end - start) / (1000 * 60)
    const height = (duration / 60) * 64
    
    return { topOffset, height }
  }

  if (isUserLoading || isLoading) {
    return (
      <div className="flex h-screen flex-col bg-background">
        <NavHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading your schedule...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <ProtectedRoute>
      <div className="flex h-screen flex-col bg-background">
        <NavHeader />

      <div className="flex-1 overflow-hidden">
        <div className="mx-auto h-full max-w-7xl px-4 py-6">
          {/* Error Banner */}
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                    Failed to load events
                  </h3>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Week Navigation */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold">Schedule</h1>
              <p className="text-sm text-muted-foreground mt-1">
                {formatWeekRange(weekStart)}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={goToToday}>
                Today
              </Button>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon-sm" onClick={goToPreviousWeek}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={goToNextWeek}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Empty State */}
          {!isLoading && events.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
                <AlertCircle className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="text-lg font-medium">No events scheduled</h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                Start by chatting with Chrona to schedule your first event!
              </p>
            </div>
          )}

          {/* Calendar Grid */}
          {events.length > 0 && (
            <div className="rounded-lg border border-border/50 bg-card overflow-hidden">
              {/* Days Header */}
              <div className="grid grid-cols-8 border-b border-border/50 bg-muted/30">
                <div className="p-3 text-xs font-medium text-muted-foreground">Time</div>
                {weekDays.map((day, idx) => {
                  const dayDate = getDayOfWeek(weekStart, idx)
                  const isTodayDay = isToday(weekStart, idx)
                  
                  return (
                    <div
                      key={day}
                      className={`p-3 text-center ${isTodayDay ? 'bg-primary/5' : ''}`}
                    >
                      <div className="text-xs font-medium text-muted-foreground">{day}</div>
                      <div className={`text-lg font-semibold mt-1 ${isTodayDay ? 'text-primary' : ''}`}>
                        {dayDate}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Time Grid */}
              <div className="overflow-y-auto max-h-[calc(100vh-16rem)]">
                <div className="grid grid-cols-8">
                  {/* Hours Column */}
                  <div className="border-r border-border/50">
                    {hours.filter(h => h >= 6 && h <= 22).map(hour => (
                      <div key={hour} className="h-16 border-b border-border/50 px-2 py-1">
                        <span className="text-xs text-muted-foreground">
                          {hour.toString().padStart(2, '0')}:00
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Day Columns */}
                  {weekDays.map((day, dayIdx) => {
                    const dayEvents = getEventsForDay(dayIdx)
                    const isTodayDay = isToday(weekStart, dayIdx)
                    
                    return (
                      <div 
                        key={day} 
                        className={`relative border-r border-border/50 last:border-r-0 ${isTodayDay ? 'bg-muted/10' : ''}`}
                      >
                        {hours.filter(h => h >= 6 && h <= 22).map(hour => (
                          <div
                            key={`${day}-${hour}`}
                            className="h-16 border-b border-border/50 hover:bg-muted/30 transition-colors"
                          />
                        ))}

                        {/* Events for this day */}
                        {dayEvents.length > 0 && (
                          <div className="absolute inset-0 pointer-events-none">
                            {dayEvents.map((event) => {
                              const { topOffset, height } = getEventPosition(event)
                              
                              if (topOffset < 0 || topOffset > (17 * 64)) return null
                              
                              return (
                                <div
                                  key={event.id}
                                  className={`absolute left-1 right-1 rounded-md p-2 pointer-events-auto cursor-pointer ${event.color} text-white text-xs overflow-hidden shadow-sm hover:shadow-md transition-shadow`}
                                  style={{
                                    top: `${topOffset}px`,
                                    height: `${Math.max(height - 4, 32)}px`,
                                  }}
                                  title={`${event.title}\n${new Date(event.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${new Date(event.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                                >
                                  <div className="font-medium truncate">{event.title}</div>
                                  <div className="text-white/80 text-[10px] mt-0.5">
                                    {new Date(event.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Event Count */}
          {events.length > 0 && (
            <div className="mt-4 text-center text-sm text-muted-foreground">
              {events.length} event{events.length !== 1 ? 's' : ''} in the next 30 days
            </div>
          )}
        </div>
      </div>
      </div>
    </ProtectedRoute>
  )
}
