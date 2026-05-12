"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { NavHeader } from "@/components/layout/nav-header"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { useUser } from "@/lib/hooks/use-user"
import { Calendar, Clock, Check, X, MoreHorizontal, Loader2, AlertCircle } from "lucide-react"
import Link from "next/link"

const priorityColors = {
  high: "text-red-500",
  medium: "text-yellow-500",
  low: "text-blue-500",
}

const priorityBgColors = {
  high: "bg-red-500/10 ring-red-500/20",
  medium: "bg-yellow-500/10 ring-yellow-500/20",
  low: "bg-blue-500/10 ring-blue-500/20",
}

const priorityDotColors = {
  high: "bg-red-500",
  medium: "bg-yellow-500",
  low: "bg-blue-500",
}

export default function QueuePage() {
  const { userId, isLoading: isUserLoading } = useUser()
  const [queueItems, setQueueItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [schedulingId, setSchedulingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    if (!userId) return

    async function fetchQueue() {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/queue?userId=${userId}`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to fetch queue items')
        }

        setQueueItems(data.items || [])
      } catch (err) {
        console.error('Failed to fetch queue:', err)
        setError(err.message)
      } finally {
        setIsLoading(false)
      }
    }

    fetchQueue()

    const handleRefresh = () => fetchQueue()
    window.addEventListener('chrona-refresh', handleRefresh)
    return () => window.removeEventListener('chrona-refresh', handleRefresh)
  }, [userId])

  const handleSchedule = async (item) => {
    if (!userId || schedulingId) return
    
    setSchedulingId(item.id)
    
    try {
      const startTime = item.suggested_time || new Date(Date.now() + 86400000).toISOString()
      const endTime = new Date(new Date(startTime).getTime() + item.duration_minutes * 60000).toISOString()
      
      const response = await fetch('/api/queue/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          queueItemId: item.id,
          title: item.title,
          start_time: startTime,
          end_time: endTime,
          description: item.notes || undefined
        })
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to schedule')
      }
      
      setQueueItems(prev => prev.filter(i => i.id !== item.id))
      
      window.dispatchEvent(new Event('chrona-refresh'))
      
    } catch (err) {
      console.error('Failed to schedule:', err)
      setError(err.message)
    } finally {
      setSchedulingId(null)
    }
  }

  const handleRemove = async (itemId) => {
    if (!userId || deletingId) return
    
    setDeletingId(itemId)
    
    try {
      const response = await fetch(`/api/queue/${itemId}?userId=${userId}`, {
        method: 'DELETE'
      })
      
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to remove')
      }
      
      setQueueItems(prev => prev.filter(i => i.id !== itemId))
      
    } catch (err) {
      console.error('Failed to remove:', err)
      setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const handleScheduleAll = async () => {
    for (const item of queueItems) {
      await handleSchedule(item)
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  }

  const handleClearQueue = async () => {
    if (!confirm('Are you sure you want to clear all queue items?')) return
    
    for (const item of queueItems) {
      await handleRemove(item.id)
    }
  }

  if (isUserLoading || isLoading) {
    return (
      <div className="flex h-screen flex-col bg-background">
        <NavHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading your queue...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <ProtectedRoute>
      <div className="flex h-screen flex-col bg-background">
        <NavHeader />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-semibold">Plan Queue</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {queueItems.length} plan{queueItems.length !== 1 ? 's' : ''} waiting to be scheduled
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                    Failed to load queue
                  </h3>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && queueItems.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Check className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="text-center mt-4">
                <h2 className="text-lg font-medium">All caught up!</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  No pending plans in your queue
                </p>
              </div>
              <Link href="/">
                <Button className="mt-6">Add a plan</Button>
              </Link>
            </div>
          )}

          {/* Queue Items */}
          {queueItems.length > 0 && (
            <>
              <div className="space-y-3">
                {queueItems.map((plan) => (
                  <Card key={plan.id} className={priorityBgColors[plan.priority]}>
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 h-2 w-2 rounded-full ${priorityDotColors[plan.priority]}`} />
                            <div className="flex-1">
                              <h3 className="font-medium">{plan.title}</h3>
                              
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                  <Clock className="h-3.5 w-3.5" />
                                  <span>{plan.duration_minutes} min</span>
                                </div>
                                
                                {plan.suggested_time && (
                                  <div className="flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span>
                                      {new Date(plan.suggested_time).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: 'numeric',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  </div>
                                )}
                                
                                {!plan.suggested_time && (
                                  <span className="text-xs bg-muted px-2 py-0.5 rounded">
                                    No time suggested
                                  </span>
                                )}

                                <span className={`text-xs font-medium ${priorityColors[plan.priority]} capitalize`}>
                                  {plan.priority} priority
                                </span>
                              </div>
                              
                              {plan.notes && (
                                <p className="text-sm text-muted-foreground mt-2">
                                  {plan.notes}
                                </p>
                              )}

                              <div className="text-xs text-muted-foreground mt-2">
                                Added {new Date(plan.created_at).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric'
                                })}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8"
                            onClick={() => handleSchedule(plan)}
                            disabled={schedulingId === plan.id || deletingId === plan.id}
                          >
                            {schedulingId === plan.id ? (
                              <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5 mr-1" />
                            )}
                            Schedule
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8"
                            onClick={() => handleRemove(plan.id)}
                            disabled={schedulingId === plan.id || deletingId === plan.id}
                            title="Remove from queue"
                          >
                            {deletingId === plan.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            className="h-8"
                            onClick={() => {
                              alert(`More options for: ${plan.title}\n\nComing soon:\n- Edit details\n- Change priority\n- Set specific time`)
                            }}
                            title="More options"
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Actions */}
              <div className="mt-8 flex justify-center gap-2">
                <Button 
                  variant="outline"
                  onClick={handleScheduleAll}
                  disabled={schedulingId || deletingId || queueItems.length === 0}
                >
                  {schedulingId ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4 mr-2" />
                  )}
                  Schedule All
                </Button>
                <Button 
                  variant="ghost"
                  onClick={handleClearQueue}
                  disabled={schedulingId || deletingId || queueItems.length === 0}
                >
                  <X className="h-4 w-4 mr-2" />
                  Clear Queue
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
      </div>
    </ProtectedRoute>
  )
}
