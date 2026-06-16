"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { NavHeader } from "@/components/layout/nav-header"
import { User, Bell, Zap, Shield, LogOut, Palette, Moon, Sun, Monitor, Loader2, Check } from "lucide-react"
import { useTheme } from "next-themes"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { useAuth } from "@/lib/contexts/auth-context"
import { updateProfile } from "@/lib/services/auth-service"
import { apiFetch } from "@/lib/api/fetch"
import Link from "next/link"

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-block h-6 w-10 rounded-full transition-colors ${checked ? "bg-primary" : "bg-muted"}`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${checked ? "left-4.5" : "left-0.5"}`}
      />
    </button>
  )
}

const DEFAULT_PREFS = {
  timezone: "UTC",
  work_hours_start: "09:00",
  work_hours_end: "17:00",
  default_event_duration: 60,
  flags: { auto_schedule: true, conflict_resolution: true, learning_mode: false, email_notifications: true, event_reminders: true }
}

export default function ProfilePage() {
  const { user, signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  const [name, setName] = useState("")
  const [prefs, setPrefs] = useState(DEFAULT_PREFS)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const email = user?.email || ""
  const initials = (name || email || "U").trim().slice(0, 2).toUpperCase()

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (user) setName(user.user_metadata?.full_name || "")
  }, [user])

  useEffect(() => {
    async function loadPrefs() {
      try {
        const res = await apiFetch("/api/preferences")
        if (!res.ok) return
        const data = await res.json()
        const p = data.preferences || {}
        setPrefs({
          timezone: p.timezone || DEFAULT_PREFS.timezone,
          work_hours_start: (p.work_hours_start || DEFAULT_PREFS.work_hours_start).slice(0, 5),
          work_hours_end: (p.work_hours_end || DEFAULT_PREFS.work_hours_end).slice(0, 5),
          default_event_duration: p.default_event_duration || DEFAULT_PREFS.default_event_duration,
          flags: { ...DEFAULT_PREFS.flags, ...(p.preferences || {}) }
        })
      } catch {
        // keep defaults
      }
    }
    if (user) loadPrefs()
  }, [user])

  const setFlag = (key) => (value) => setPrefs((p) => ({ ...p, flags: { ...p.flags, [key]: value } }))

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    try {
      await updateProfile({ full_name: name })
      await apiFetch("/api/preferences", {
        method: "PUT",
        body: JSON.stringify({
          timezone: prefs.timezone,
          work_hours_start: prefs.work_hours_start,
          work_hours_end: prefs.work_hours_end,
          default_event_duration: Number(prefs.default_event_duration),
          preferences: prefs.flags
        })
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  const flagRows = [
    { key: "auto_schedule", title: "Auto-schedule suggestions", desc: "Automatically suggest time slots for new plans", group: "ai" },
    { key: "conflict_resolution", title: "Smart conflict resolution", desc: "Proactively suggest free slots on conflicts", group: "ai" },
    { key: "learning_mode", title: "Learning mode", desc: "Learn from your scheduling patterns", group: "ai" },
    { key: "email_notifications", title: "Email notifications", desc: "Receive updates via email", group: "notif" },
    { key: "event_reminders", title: "Event reminders", desc: "Get reminded before scheduled events", group: "notif" }
  ]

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
            <div className="mb-8 flex items-center gap-4">
              <Avatar size="lg">
                <AvatarFallback className="text-lg">{initials}</AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-semibold">{name || "Your profile"}</h1>
                <p className="text-sm text-muted-foreground">{email}</p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Account */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <CardTitle>Account Information</CardTitle>
                  </div>
                  <CardDescription>Manage your personal information and scheduling defaults</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Full name</label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} className="h-10" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <Input value={email} disabled className="h-10" />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Timezone</label>
                      <Input
                        value={prefs.timezone}
                        onChange={(e) => setPrefs((p) => ({ ...p, timezone: e.target.value }))}
                        placeholder="e.g. America/Los_Angeles"
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Default duration (min)</label>
                      <Input
                        type="number"
                        min={5}
                        max={480}
                        value={prefs.default_event_duration}
                        onChange={(e) => setPrefs((p) => ({ ...p, default_event_duration: e.target.value }))}
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Work hours start</label>
                      <Input
                        type="time"
                        value={prefs.work_hours_start}
                        onChange={(e) => setPrefs((p) => ({ ...p, work_hours_start: e.target.value }))}
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Work hours end</label>
                      <Input
                        type="time"
                        value={prefs.work_hours_end}
                        onChange={(e) => setPrefs((p) => ({ ...p, work_hours_end: e.target.value }))}
                        className="h-10"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <Button size="sm" onClick={handleSave} disabled={saving}>
                      {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Save changes
                    </Button>
                    {saved && (
                      <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
                        <Check className="h-4 w-4" /> Saved
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Appearance */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    <CardTitle>Appearance</CardTitle>
                  </div>
                  <CardDescription>Customize the look and feel of Chrona</CardDescription>
                </CardHeader>
                <CardContent>
                  <label className="mb-3 block text-sm font-medium">Theme</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "light", label: "Light", icon: Sun },
                      { value: "dark", label: "Dark", icon: Moon },
                      { value: "system", label: "System", icon: Monitor }
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setTheme(opt.value)}
                        className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                          mounted && theme === opt.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                        }`}
                      >
                        <opt.icon className="h-5 w-5" />
                        <span className="text-sm font-medium">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    💡 Tip: Press <kbd className="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold">D</kbd> to toggle light/dark
                  </p>
                </CardContent>
              </Card>

              {/* AI behavior */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    <CardTitle>AI Behavior</CardTitle>
                  </div>
                  <CardDescription>Customize how Chrona assists you</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1">
                  {flagRows.filter((r) => r.group === "ai").map((row, i) => (
                    <div key={row.key} className={`flex items-center justify-between py-2 ${i > 0 ? "border-t" : ""}`}>
                      <div>
                        <div className="text-sm font-medium">{row.title}</div>
                        <div className="text-xs text-muted-foreground">{row.desc}</div>
                      </div>
                      <Toggle checked={!!prefs.flags[row.key]} onChange={setFlag(row.key)} />
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Notifications */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4" />
                    <CardTitle>Notifications</CardTitle>
                  </div>
                  <CardDescription>Preferences are saved to your profile (delivery not yet enabled)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1">
                  {flagRows.filter((r) => r.group === "notif").map((row, i) => (
                    <div key={row.key} className={`flex items-center justify-between py-2 ${i > 0 ? "border-t" : ""}`}>
                      <div>
                        <div className="text-sm font-medium">{row.title}</div>
                        <div className="text-xs text-muted-foreground">{row.desc}</div>
                      </div>
                      <Toggle checked={!!prefs.flags[row.key]} onChange={setFlag(row.key)} />
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Security */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    <CardTitle>Security</CardTitle>
                  </div>
                  <CardDescription>Manage your account security</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Link href="/reset-password" className="block">
                    <Button variant="outline" size="sm" className="w-full justify-start">Change password</Button>
                  </Link>
                  <Button variant="outline" size="sm" className="w-full justify-start" disabled>
                    Two-factor authentication <span className="ml-auto text-xs text-muted-foreground">Coming soon</span>
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" disabled>
                    Connected accounts <span className="ml-auto text-xs text-muted-foreground">Coming soon</span>
                  </Button>
                </CardContent>
              </Card>

              <div className="flex justify-center pt-4">
                <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={signOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
