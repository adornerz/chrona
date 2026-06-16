"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { apiFetch } from "@/lib/api/fetch"
import { toLocalInput, fromLocalInput, formatNice } from "@/lib/utils/datetime"
import { Trash2, Loader2, AlertTriangle } from "lucide-react"

const empty = { title: "", start_time: "", end_time: "", description: "", location: "" }

/**
 * Create / edit / delete a calendar event. Handles the 409 conflict response by
 * surfacing the suggested next free slot for one-click acceptance.
 *
 * Props: open, onOpenChange, mode ('create'|'edit'), event, onSaved
 */
export function EventDialog({ open, onOpenChange, mode = "create", event = null, onSaved }) {
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)
  const [conflict, setConflict] = useState(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setConflict(null)
    if (event) {
      setForm({
        title: event.title || "",
        start_time: toLocalInput(event.start_time),
        end_time: toLocalInput(event.end_time),
        description: event.description || "",
        location: event.location || ""
      })
    } else {
      setForm(empty)
    }
  }, [open, event])

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async (force = false) => {
    setSaving(true)
    setError(null)
    setConflict(null)

    const payload = {
      title: form.title,
      start_time: fromLocalInput(form.start_time),
      end_time: fromLocalInput(form.end_time),
      description: form.description || undefined,
      location: form.location || undefined,
      force
    }

    const url = mode === "edit" && event ? `/api/events/${event.id}` : "/api/events"
    const method = mode === "edit" && event ? "PATCH" : "POST"

    try {
      const res = await apiFetch(url, { method, body: JSON.stringify(payload) })
      const data = await res.json()

      if (res.status === 409) {
        setConflict(data)
        return
      }
      if (!res.ok) throw new Error(data.error || "Failed to save event")

      onSaved?.()
      onOpenChange(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const useSuggested = () => {
    if (!conflict?.suggested_slot) return
    setForm((f) => ({
      ...f,
      start_time: toLocalInput(conflict.suggested_slot.start_time),
      end_time: toLocalInput(conflict.suggested_slot.end_time)
    }))
    setConflict(null)
  }

  const remove = async () => {
    if (!event) return
    setDeleting(true)
    setError(null)
    try {
      const res = await apiFetch(`/api/events/${event.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to delete event")
      }
      onSaved?.()
      onOpenChange(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  const canSave = form.title.trim() && form.start_time && form.end_time

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit event" : "New event"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Title</label>
            <Input value={form.title} onChange={update("title")} placeholder="Event title" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Starts</label>
              <Input type="datetime-local" value={form.start_time} onChange={update("start_time")} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Ends</label>
              <Input type="datetime-local" value={form.end_time} onChange={update("end_time")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Location</label>
            <Input value={form.location} onChange={update("location")} placeholder="Optional" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Textarea value={form.description} onChange={update("description")} placeholder="Optional" rows={2} />
          </div>

          {conflict && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Conflicts with “{conflict.conflict?.title}”.
              </div>
              {conflict.suggested_slot && (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    Next free: {formatNice(conflict.suggested_slot.start_time)}
                  </span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={useSuggested}>Use it</Button>
                    <Button size="sm" onClick={() => save(true)} disabled={saving}>Book anyway</Button>
                  </div>
                </div>
              )}
              {!conflict.suggested_slot && (
                <Button size="sm" className="mt-2" onClick={() => save(true)} disabled={saving}>Book anyway</Button>
              )}
            </div>
          )}

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <DialogFooter>
          {mode === "edit" && (
            <Button variant="ghost" className="text-destructive hover:text-destructive sm:mr-auto" onClick={remove} disabled={deleting}>
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1" />}
              Delete
            </Button>
          )}
          <Button onClick={() => save(false)} disabled={!canSave || saving}>
            {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            {mode === "edit" ? "Save changes" : "Create event"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
