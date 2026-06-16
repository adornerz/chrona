"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { apiFetch } from "@/lib/api/fetch"
import { Loader2 } from "lucide-react"

const PRIORITIES = ["low", "medium", "high"]

/** Edit a queue item's title, duration, priority and notes. */
export function QueueEditDialog({ open, onOpenChange, item, onSaved }) {
  const [form, setForm] = useState({ title: "", duration_minutes: 30, priority: "medium", notes: "" })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (open && item) {
      setForm({
        title: item.title || "",
        duration_minutes: item.duration_minutes || 30,
        priority: item.priority || "medium",
        notes: item.notes || ""
      })
      setError(null)
    }
  }, [open, item])

  if (!item) return null

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      const res = await apiFetch(`/api/queue/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: form.title,
          duration_minutes: Number(form.duration_minutes),
          priority: form.priority,
          notes: form.notes || null
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to update")
      onSaved?.()
      onOpenChange(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit plan</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Title</label>
            <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Duration (min)</label>
              <Input
                type="number"
                min={1}
                max={480}
                value={form.duration_minutes}
                onChange={(e) => setForm((f) => ({ ...f, duration_minutes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Priority</label>
              <div className="flex gap-1">
                {PRIORITIES.map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={form.priority === p ? "default" : "outline"}
                    className="flex-1 capitalize"
                    onClick={() => setForm((f) => ({ ...f, priority: p }))}
                  >
                    {p}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Notes</label>
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          </div>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <DialogFooter>
          <Button onClick={save} disabled={!form.title.trim() || saving}>
            {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
