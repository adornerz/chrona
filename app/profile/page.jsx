"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { NavHeader } from "@/components/layout/nav-header"
import { User, Bell, Zap, Shield, LogOut, Palette, Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "next-themes"
import { ProtectedRoute } from "@/components/auth/protected-route"
import Link from "next/link"

export default function ProfilePage() {
  const [name, setName] = useState("Alex Chen")
  const [email, setEmail] = useState("alex@example.com")
  const [timezone, setTimezone] = useState("America/Los_Angeles")
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <ProtectedRoute>
      <div className="flex h-screen flex-col bg-background">
        <NavHeader />

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-4 py-8">
          {/* Profile Header */}
          <div className="mb-8">
            <div className="flex items-center gap-4">
              <Avatar size="lg">
                <AvatarFallback className="text-lg">AC</AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-semibold">{name}</h1>
                <p className="text-sm text-muted-foreground">{email}</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Account Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <CardTitle>Account Information</CardTitle>
                </div>
                <CardDescription>
                  Manage your personal information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="name" className="text-sm font-medium">
                    Full name
                  </label>
                  <Input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium">
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="timezone" className="text-sm font-medium">
                    Timezone
                  </label>
                  <Input
                    id="timezone"
                    type="text"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="h-10"
                  />
                </div>

                <div className="pt-2">
                  <Button size="sm">Save changes</Button>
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
                <CardDescription>
                  Customize the look and feel of Chrona
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-3 block">Theme</label>
                  {mounted && (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => setTheme('light')}
                        className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                          theme === 'light'
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <Sun className="h-5 w-5" />
                        <span className="text-sm font-medium">Light</span>
                      </button>
                      <button
                        onClick={() => setTheme('dark')}
                        className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                          theme === 'dark'
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <Moon className="h-5 w-5" />
                        <span className="text-sm font-medium">Dark</span>
                      </button>
                      <button
                        onClick={() => setTheme('system')}
                        className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                          theme === 'system'
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <Monitor className="h-5 w-5" />
                        <span className="text-sm font-medium">System</span>
                      </button>
                    </div>
                  )}
                  {!mounted && (
                    <div className="grid grid-cols-3 gap-2">
                      <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-border p-4">
                        <Sun className="h-5 w-5 animate-pulse" />
                        <span className="text-sm font-medium">Light</span>
                      </div>
                      <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-border p-4">
                        <Moon className="h-5 w-5 animate-pulse" />
                        <span className="text-sm font-medium">Dark</span>
                      </div>
                      <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-border p-4">
                        <Monitor className="h-5 w-5 animate-pulse" />
                        <span className="text-sm font-medium">System</span>
                      </div>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">
                    {theme === 'system' 
                      ? 'Automatically switches between light and dark based on your system preference'
                      : theme === 'light'
                      ? 'Always use light mode'
                      : 'Always use dark mode'
                    }
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    💡 Tip: Press <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-muted rounded">D</kbd> to quickly toggle between light and dark
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* AI Preferences */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  <CardTitle>AI Behavior</CardTitle>
                </div>
                <CardDescription>
                  Customize how Chrona assists you
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium text-sm">Auto-schedule suggestions</div>
                    <div className="text-xs text-muted-foreground">
                      Automatically suggest time slots for new plans
                    </div>
                  </div>
                  <div className="relative inline-block w-10 h-6 transition duration-200 ease-in-out rounded-full bg-primary cursor-pointer">
                    <span className="absolute left-0.5 top-0.5 bg-white rounded-full h-5 w-5 transform translate-x-4 transition"></span>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-t">
                  <div>
                    <div className="font-medium text-sm">Smart conflict resolution</div>
                    <div className="text-xs text-muted-foreground">
                      Proactively resolve scheduling conflicts
                    </div>
                  </div>
                  <div className="relative inline-block w-10 h-6 transition duration-200 ease-in-out rounded-full bg-primary cursor-pointer">
                    <span className="absolute left-0.5 top-0.5 bg-white rounded-full h-5 w-5 transform translate-x-4 transition"></span>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-t">
                  <div>
                    <div className="font-medium text-sm">Learning mode</div>
                    <div className="text-xs text-muted-foreground">
                      Learn from your scheduling patterns and preferences
                    </div>
                  </div>
                  <div className="relative inline-block w-10 h-6 transition duration-200 ease-in-out rounded-full bg-muted cursor-pointer">
                    <span className="absolute left-0.5 top-0.5 bg-white rounded-full h-5 w-5 transform transition"></span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Notifications */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  <CardTitle>Notifications</CardTitle>
                </div>
                <CardDescription>
                  Manage your notification preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium text-sm">Email notifications</div>
                    <div className="text-xs text-muted-foreground">
                      Receive updates via email
                    </div>
                  </div>
                  <div className="relative inline-block w-10 h-6 transition duration-200 ease-in-out rounded-full bg-primary cursor-pointer">
                    <span className="absolute left-0.5 top-0.5 bg-white rounded-full h-5 w-5 transform translate-x-4 transition"></span>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-t">
                  <div>
                    <div className="font-medium text-sm">Event reminders</div>
                    <div className="text-xs text-muted-foreground">
                      Get reminded before scheduled events
                    </div>
                  </div>
                  <div className="relative inline-block w-10 h-6 transition duration-200 ease-in-out rounded-full bg-primary cursor-pointer">
                    <span className="absolute left-0.5 top-0.5 bg-white rounded-full h-5 w-5 transform translate-x-4 transition"></span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Security */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  <CardTitle>Security</CardTitle>
                </div>
                <CardDescription>
                  Manage your account security
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" size="sm" className="w-full justify-start">
                  Change password
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start">
                  Two-factor authentication
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start">
                  Connected accounts
                </Button>
              </CardContent>
            </Card>

            {/* Sign Out */}
            <div className="flex justify-center pt-4">
              <Link href="/login">
                <Button variant="ghost" className="text-destructive hover:text-destructive">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign out
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
      </div>
    </ProtectedRoute>
  )
}
