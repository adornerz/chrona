"use client"

import { Button } from "@/components/ui/button"
import { Calendar, Clock, Menu, LogOut } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { ThemeToggle } from "@/components/theme-toggle"

export function NavHeader() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()

  const isActive = (path) => pathname === path

  const handleSignOut = async () => {
    await signOut()
  }

  return (
    <header className="border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Link href="/">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground cursor-pointer hover:opacity-90 transition-opacity">
              <Clock className="h-4 w-4" />
            </div>
          </Link>
          <span className="font-semibold">Chrona</span>
        </div>
        
        <nav className="hidden md:flex items-center gap-1">
          <Link href="/">
            <Button variant="ghost" size="sm" className={isActive("/") ? "bg-muted" : ""}>
              Chat
            </Button>
          </Link>
          <Link href="/schedule">
            <Button variant="ghost" size="sm" className={isActive("/schedule") ? "bg-muted" : ""}>
              <Calendar className="h-4 w-4" />
              Schedule
            </Button>
          </Link>
          <Link href="/queue">
            <Button variant="ghost" size="sm" className={isActive("/queue") ? "bg-muted" : ""}>
              Queue
            </Button>
          </Link>
          <Link href="/profile">
            <Button variant="ghost" size="sm" className={isActive("/profile") ? "bg-muted" : ""}>
              Profile
            </Button>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleSignOut}
              className="hidden md:flex"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" className="md:hidden">
            <Menu className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}
