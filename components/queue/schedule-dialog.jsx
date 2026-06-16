"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiFetch } from "@/lib/api/fetch"
import { toLocalInput, fromLocalInput, addMinutesIso, formatNice } from "@/lib/utils/datetime"
import { Loader2, AlertTriangle } from "lucide-react"

function defaultStart(item) {
  if (item?.suggested_time) return toLocalInput(item.suggested_time)
  const d = new Date()
  d.setMinutes(0, 0, 0)
  d.setHours(d.getHours() + 1)
  return toLocalInput(d.toISOString())
}

/** Schedule a queue item at a chosen time, with a live conflict → suggestion flow. */
export function ScheduleDialog({ open, onOpenChange, item, onScheduled }) {
  const [start, setStart] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [conflict, setConflict] = useState(null)

  useEffect(() => {
    if (open && item) {
      setStart(defaultStart(item))
      setError(null)
      setConflict(null)
    }
  }, [open, item])

  if (!item) return null

  const submit = async (force = false) => {
    setSaving(true)
    setError(null)
    setConflict(null)
    const startIso = fromLocalInput(start)
    const endIso = addMinutesIso(startIso, item.duration_minutes)

    try {
      const res = await apiFetch("/api/queue/schedule", {
        method: "POST",
        body: JSON.stringify({
          queueItemId: item.id,
          title: item.title,
          start_time: startIso,
          end_time: endIso,
          description: item.notes || undefined,
          force
        })
      })
      const data = await res.json()
      if (res.status === 409) {
        setConflict(data)
        return
      }
      if (!res.ok) throw new Error(data.error || "Failed to schedule")
      onScheduled?.(item.id)
      onOpenChange(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const useSuggested = () => {
    if (!conflict?.suggested_slot) return
    setStart(toLocalInput(conflict.suggested_slot.start_time))
    setConflict(null)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule “{item.title}”</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Duration: {item.duration_minutes} min</p>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Start time</label>
            <Input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>

          {conflict && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Conflicts with “{conflict.conflict?.title}”.
              </div>
              {conflict.suggested_slot && (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">Next free: {formatNice(conflict.suggested_slot.start_time)}</span>
                  <Button size="sm" variant="outline" onClick={useSuggested}>Use it</Button>
                </div>
              )}
            </div>
          )}

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <DialogFooter>
          {conflict && (
            <Button variant="outline" onClick={() => submit(true)} disabled={saving}>Book anyway</Button>
          )}
          <Button onClick={() => submit(false)} disabled={!start || saving}>
            {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
