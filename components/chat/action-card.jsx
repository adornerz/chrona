"use client"

import { motion } from "framer-motion"
import { CalendarPlus, CalendarClock, CalendarX, ListPlus, MapPin, Clock, AlertTriangle } from "lucide-react"

const ACTION_STYLES = {
  create_event: {
    icon: CalendarPlus,
    label: "Event scheduled",
    ring: "border-green-500/30 bg-green-500/10",
    accent: "text-green-600 dark:text-green-400"
  },
  update_event: {
    icon: CalendarClock,
    label: "Event updated",
    ring: "border-blue-500/30 bg-blue-500/10",
    accent: "text-blue-600 dark:text-blue-400"
  },
  delete_event: {
    icon: CalendarX,
    label: "Event cancelled",
    ring: "border-red-500/30 bg-red-500/10",
    accent: "text-red-600 dark:text-red-400"
  },
  add_to_queue: {
    icon: ListPlus,
    label: "Added to queue",
    ring: "border-amber-500/30 bg-amber-500/10",
    accent: "text-amber-600 dark:text-amber-400"
  }
}

function formatRange(start, end) {
  if (!start) return null
  const s = new Date(start)
  const opts = { weekday: "short", month: "short", day: "numeric" }
  const time = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
  if (!end) return `${s.toLocaleDateString([], opts)} · ${time(s)}`
  const e = new Date(end)
  return `${s.toLocaleDateString([], opts)} · ${time(s)} – ${time(e)}`
}

const cardMotion = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: "spring", stiffness: 400, damping: 28 }
}

export function ActionCard({ action }) {
  const style = ACTION_STYLES[action.tool]
  if (!style) return null

  const Icon = style.icon
  const data = action.result || {}
  const isQueue = action.tool === "add_to_queue"
  const isDelete = action.tool === "delete_event"

  return (
    <motion.div {...cardMotion} className={`flex items-start gap-3 rounded-xl border p-3 ${style.ring}`}>
      <div className={`mt-0.5 ${style.accent}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className={`text-xs font-medium ${style.accent}`}>{style.label}</div>
        <div className={`truncate text-sm font-semibold ${isDelete ? "line-through opacity-80" : ""}`}>
          {data.title || "Untitled"}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {isQueue ? (
            <>
              {data.duration_minutes != null && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {data.duration_minutes} min
                </span>
              )}
              {data.priority && <span className="capitalize">{data.priority} priority</span>}
            </>
          ) : (
            <>
              {formatRange(data.start_time, data.end_time) && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {formatRange(data.start_time, data.end_time)}
                </span>
              )}
              {data.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {data.location}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export function WarningCard({ text }) {
  return (
    <motion.div
      {...cardMotion}
      className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600 dark:text-amber-400" />
      <p className="text-sm text-amber-800 dark:text-amber-200">{text}</p>
    </motion.div>
  )
}
