"use client"

import { useState, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { NavHeader } from "@/components/layout/nav-header"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { ScheduleDialog } from "@/components/queue/schedule-dialog"
import { QueueEditDialog } from "@/components/queue/queue-edit-dialog"
import { useUser } from "@/lib/hooks/use-user"
import { apiFetch } from "@/lib/api/fetch"
import { addMinutesIso } from "@/lib/utils/datetime"
import { Calendar, Clock, Check, X, MoreHorizontal, Loader2, AlertCircle } from "lucide-react"
import Link from "next/link"

const priorityColors = { high: "text-red-500", medium: "text-yellow-500", low: "text-blue-500" }
const priorityBgColors = {
  high: "bg-red-500/10 ring-red-500/20",
  medium: "bg-yellow-500/10 ring-yellow-500/20",
  low: "bg-blue-500/10 ring-blue-500/20"
}
const priorityDotColors = { high: "bg-red-500", medium: "bg-yellow-500", low: "bg-blue-500" }

export default function QueuePage() {
  const { userId } = useUser()
  const [queueItems, setQueueItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [busyAll, setBusyAll] = useState(false)
  const [scheduleItem, setScheduleItem] = useState(null)
  const [editItem, setEditItem] = useState(null)

  const fetchQueue = useCallback(async () => {
    if (!userId) return
    setError(null)
    try {
      const res = await apiFetch("/api/queue")
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to fetch queue items")
      setQueueItems(data.items || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    fetchQueue()
    const handleRefresh = () => fetchQueue()
    window.addEventListener("chrona-refresh", handleRefresh)
    return () => window.removeEventListener("chrona-refresh", handleRefresh)
  }, [userId, fetchQueue])

  const removeFromState = (id) => setQueueItems((prev) => prev.filter((i) => i.id !== id))

  const handleRemove = async (itemId) => {
    if (deletingId) return
    setDeletingId(itemId)
    try {
      const res = await apiFetch(`/api/queue/${itemId}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to remove")
      }
      removeFromState(itemId)
    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  // Schedule every pending item, auto-avoiding conflicts via the suggested slot.
  const handleScheduleAll = async () => {
    setBusyAll(true)
    setError(null)
    try {
      for (const item of [...queueItems]) {
        const base = item.suggested_time || addMinutesIso(new Date().toISOString(), 60)
        let res = await apiFetch("/api/queue/schedule", {
          method: "POST",
          body: JSON.stringify({
            queueItemId: item.id,
            title: item.title,
            start_time: base,
            end_time: addMinutesIso(base, item.duration_minutes),
            description: item.notes || undefined
          })
        })
        if (res.status === 409) {
          const data = await res.json()
          if (data.suggested_slot) {
            res = await apiFetch("/api/queue/schedule", {
              method: "POST",
              body: JSON.stringify({
                queueItemId: item.id,
                title: item.title,
                start_time: data.suggested_slot.start_time,
                end_time: data.suggested_slot.end_time,
                description: item.notes || undefined,
                force: true
              })
            })
          }
        }
        if (res.ok) removeFromState(item.id)
      }
      window.dispatchEvent(new Event("chrona-refresh"))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyAll(false)
    }
  }

  const handleClearQueue = async () => {
    if (!confirm("Are you sure you want to clear all queue items?")) return
    setBusyAll(true)
    for (const item of [...queueItems]) {
      await handleRemove(item.id)
    }
    setBusyAll(false)
  }

  if (isLoading) {
    return (
      <div className="flex h-dvh flex-col bg-background">
        <NavHeader />
        <div className="flex flex-1 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading your queue…
        </div>
      </div>
    )
  }

  return (
    <ProtectedRoute>
      <div className="flex h-dvh flex-col bg-background">
        <NavHeader />

        <div className="flex-1 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mx-auto max-w-4xl px-4 py-8"
          >
            <div className="mb-8">
              <h1 className="text-2xl font-semibold">Plan Queue</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {queueItems.length} plan{queueItems.length !== 1 ? "s" : ""} waiting to be scheduled
              </p>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                <AlertCircle className="mt-0.5 h-5 w-5 text-red-600 dark:text-red-400" />
                <p className="flex-1 text-sm text-red-700 dark:text-red-300">{error}</p>
                <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800 dark:text-red-400">×</button>
              </div>
            )}

            {queueItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                  <Check className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="mt-4 text-center">
                  <h2 className="text-lg font-medium">All caught up!</h2>
                  <p className="mt-1 text-sm text-muted-foreground">No pending plans in your queue</p>
                </div>
                <Link href="/">
                  <Button className="mt-6">Add a plan</Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {queueItems.map((plan) => (
                      <motion.div
                        key={plan.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -24 }}
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      >
                        <Card className={priorityBgColors[plan.priority]}>
                          <CardContent className="py-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                <div className={`mt-0.5 h-2 w-2 rounded-full ${priorityDotColors[plan.priority]}`} />
                                <div className="flex-1">
                                  <h3 className="font-medium">{plan.title}</h3>
                                  <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-1.5">
                                      <Clock className="h-3.5 w-3.5" /> {plan.duration_minutes} min
                                    </span>
                                    {plan.suggested_time && (
                                      <span className="flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5" />
                                        {new Date(plan.suggested_time).toLocaleDateString("en-US", {
                                          month: "short",
                                          day: "numeric",
                                          hour: "numeric",
                                          minute: "2-digit"
                                        })}
                                      </span>
                                    )}
                                    <span className={`text-xs font-medium capitalize ${priorityColors[plan.priority]}`}>
                                      {plan.priority} priority
                                    </span>
                                  </div>
                                  {plan.notes && <p className="mt-2 text-sm text-muted-foreground">{plan.notes}</p>}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8"
                                  onClick={() => setScheduleItem(plan)}
                                  disabled={deletingId === plan.id}
                                  title="Schedule"
                                >
                                  <Check className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Schedule</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8"
                                  onClick={() => handleRemove(plan.id)}
                                  disabled={deletingId === plan.id}
                                  title="Remove from queue"
                                >
                                  {deletingId === plan.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                                </Button>
                                <Button size="icon-sm" variant="ghost" className="h-8" onClick={() => setEditItem(plan)} title="Edit">
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                <div className="mt-8 flex justify-center gap-2">
                  <Button variant="outline" onClick={handleScheduleAll} disabled={busyAll}>
                    {busyAll ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                    Schedule All
                  </Button>
                  <Button variant="ghost" onClick={handleClearQueue} disabled={busyAll}>
                    <X className="mr-2 h-4 w-4" /> Clear Queue
                  </Button>
                </div>
              </>
            )}
          </motion.div>
        </div>

        <ScheduleDialog
          open={!!scheduleItem}
          onOpenChange={(v) => !v && setScheduleItem(null)}
          item={scheduleItem}
          onScheduled={(id) => {
            removeFromState(id)
            window.dispatchEvent(new Event("chrona-refresh"))
          }}
        />
        <QueueEditDialog
          open={!!editItem}
          onOpenChange={(v) => !v && setEditItem(null)}
          item={editItem}
          onSaved={fetchQueue}
        />
      </div>
    </ProtectedRoute>
  )
}
