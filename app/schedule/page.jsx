"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion } from "framer-motion"
import FullCalendar from "@fullcalendar/react"
import dayGridPlugin from "@fullcalendar/daygrid"
import timeGridPlugin from "@fullcalendar/timegrid"
import interactionPlugin from "@fullcalendar/interaction"
import listPlugin from "@fullcalendar/list"
import { NavHeader } from "@/components/layout/nav-header"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { EventDialog } from "@/components/calendar/event-dialog"
import { useUser } from "@/lib/hooks/use-user"
import { apiFetch } from "@/lib/api/fetch"
import { addMinutesIso, formatNice } from "@/lib/utils/datetime"
import { Loader2, AlertCircle, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

const PALETTE = ["#3b82f6", "#8b5cf6", "#22c55e", "#f97316", "#ec4899", "#06b6d4", "#eab308", "#ef4444"]

function colorFor(id = "") {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  return PALETTE[hash % PALETTE.length]
}

export default function SchedulePage() {
  const { userId } = useUser()
  const [events, setEvents] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState("create")
  const [activeEvent, setActiveEvent] = useState(null)
  const [isMobile, setIsMobile] = useState(false)
  const calendarRef = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)")
    const apply = () => setIsMobile(mq.matches)
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])

  const fetchEvents = useCallback(async () => {
    if (!userId) return
    setError(null)
    try {
      const res = await apiFetch("/api/events?days=120")
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to fetch events")
      setEvents(data.events || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    fetchEvents()
    const handleRefresh = () => fetchEvents()
    window.addEventListener("chrona-refresh", handleRefresh)
    return () => window.removeEventListener("chrona-refresh", handleRefresh)
  }, [userId, fetchEvents])

  const fcEvents = events.map((e) => ({
    id: e.id,
    title: e.title,
    start: e.start_time,
    end: e.end_time,
    backgroundColor: colorFor(e.id),
    borderColor: colorFor(e.id),
    extendedProps: { raw: e }
  }))

  const openCreate = (start, end) => {
    setDialogMode("create")
    setActiveEvent(start ? { start_time: start, end_time: end } : null)
    setDialogOpen(true)
  }

  const handleSelect = (info) => {
    openCreate(info.start.toISOString(), info.end.toISOString())
  }

  const handleEventClick = (info) => {
    setDialogMode("edit")
    setActiveEvent(info.event.extendedProps.raw)
    setDialogOpen(true)
  }

  // Drag-move or resize → persist; on conflict, revert and surface the suggestion.
  const handleEventChange = async (info) => {
    const { event } = info
    const startIso = event.start.toISOString()
    const endIso = event.end ? event.end.toISOString() : addMinutesIso(startIso, 60)
    try {
      const res = await apiFetch(`/api/events/${event.id}`, {
        method: "PATCH",
        body: JSON.stringify({ start_time: startIso, end_time: endIso })
      })
      const data = await res.json()
      if (res.status === 409) {
        info.revert()
        setError(
          `That overlaps “${data.conflict?.title}”.` +
            (data.suggested_slot ? ` Next free slot: ${formatNice(data.suggested_slot.start_time)}.` : "")
        )
        return
      }
      if (!res.ok) throw new Error(data.error || "Failed to move event")
      fetchEvents()
    } catch (err) {
      info.revert()
      setError(err.message)
    }
  }

  return (
    <ProtectedRoute>
      <div className="flex h-dvh flex-col bg-background">
        <NavHeader />

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex-1 overflow-hidden"
        >
          <div className="mx-auto flex h-full max-w-7xl flex-col px-4 py-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold">Schedule</h1>
                <p className="hidden text-sm text-muted-foreground sm:block">
                  Click a slot to add · drag to move · click an event to edit
                </p>
              </div>
              <Button size="sm" className="shrink-0" onClick={() => openCreate()}>
                <Plus className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">New event</span>
              </Button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600 dark:text-amber-400" />
                <p className="flex-1 text-sm text-amber-800 dark:text-amber-200">{error}</p>
                <button onClick={() => setError(null)} className="text-amber-600 hover:text-amber-800 dark:text-amber-400">×</button>
              </div>
            )}

            {isLoading ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading your schedule…
              </div>
            ) : (
              <div className="chrona-calendar min-h-0 flex-1 rounded-xl border border-border/50 bg-card p-3">
                <FullCalendar
                  key={isMobile ? "mobile" : "desktop"}
                  ref={calendarRef}
                  plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
                  initialView={isMobile ? "listWeek" : "timeGridWeek"}
                  headerToolbar={
                    isMobile
                      ? { left: "prev,next", center: "title", right: "listWeek,timeGridDay" }
                      : { left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay" }
                  }
                  buttonText={{ today: "Today", month: "Month", week: "Week", day: "Day", list: "Agenda" }}
                  events={fcEvents}
                  height="100%"
                  selectable
                  selectMirror
                  editable
                  nowIndicator
                  dayMaxEvents
                  slotMinTime="06:00:00"
                  slotMaxTime="23:00:00"
                  scrollTime="08:00:00"
                  select={handleSelect}
                  eventClick={handleEventClick}
                  eventDrop={handleEventChange}
                  eventResize={handleEventChange}
                />
              </div>
            )}
          </div>
        </motion.div>

        <EventDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          mode={dialogMode}
          event={activeEvent}
          onSaved={fetchEvents}
        />
      </div>
    </ProtectedRoute>
  )
}
