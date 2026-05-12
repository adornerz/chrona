"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { NavHeader } from "@/components/layout/nav-header"
import { MessageBubble } from "@/components/chat/message-bubble"
import { ChatInput } from "@/components/chat/chat-input"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { useUser } from "@/lib/hooks/use-user"
import { Clock, AlertCircle, CheckCircle2 } from "lucide-react"

const initialMessage = {
  id: 1,
  type: "assistant",
  content: "Hi! I'm Chrona, your AI scheduling assistant. I can help you schedule meetings, manage your calendar, and keep track of tasks. Try saying something like 'Schedule lunch tomorrow at 1pm' or 'What's on my schedule this week?'",
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function HomePage() {
  const { userId, isLoading: isUserLoading } = useUser()
  const [messages, setMessages] = useState([initialMessage])
  const [inputValue, setInputValue] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading || !userId) return
    
    const userMessage = {
      id: Date.now(),
      type: "user",
      content: inputValue,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    
    setMessages(prev => [...prev, userMessage])
    setInputValue("")
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: inputValue,
          userId: userId
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response')
      }

      let assistantContent = data.message || "I processed your request."

      if (data.actions_executed && data.actions_executed.length > 0) {
        const actions = data.actions_executed.map(action => {
          const toolName = action.tool.replace(/_/g, ' ')
          return `✓ ${toolName}`
        }).join('\n')
        
        assistantContent += `\n\n${actions}`
      }

      if (data.warnings && data.warnings.length > 0) {
        assistantContent += `\n\n⚠️ Note: ${data.warnings.join(', ')}`
      }

      const assistantMessage = {
        id: Date.now() + 1,
        type: "assistant",
        content: assistantContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        metadata: {
          intent: data.debug?.intent,
          confidence: data.debug?.confidence,
          actions: data.actions_executed
        }
      }

      setMessages(prev => [...prev, assistantMessage])

    } catch (err) {
      console.error('Chat error:', err)
      setError(err.message)
      
      const errorMessage = {
        id: Date.now() + 1,
        type: "assistant",
        content: `I'm sorry, I encountered an error: ${err.message}. Please try again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true
      }
      
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <ProtectedRoute>
      <div className="flex h-screen flex-col bg-background">
        <NavHeader />

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-8">
          {/* Error Banner */}
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                    Connection Error
                  </h3>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                    {error}
                  </p>
                </div>
                <button
                  onClick={() => setError(null)}
                  className="text-red-600 hover:text-red-800 dark:text-red-400"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          <div className="space-y-6">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            
            {/* Loading indicator */}
            {isLoading && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                  <Clock className="h-4 w-4 text-muted-foreground animate-pulse" />
                </div>
                <div className="flex items-center gap-1 rounded-2xl bg-muted px-4 py-2.5">
                  <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Empty State */}
          {messages.length === 0 && !isLoading && (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Clock className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="text-center">
                <h2 className="text-lg font-medium">Start a conversation</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Ask me to schedule meetings, find time slots, or manage your calendar
                </p>
              </div>
              <div className="flex flex-wrap gap-2 mt-4 justify-center">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setInputValue("Schedule a meeting tomorrow at 3pm")
                  }}
                >
                  Schedule a meeting
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setInputValue("Find time for lunch this week")
                  }}
                >
                  Find time for lunch
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setInputValue("What's on my schedule?")
                  }}
                >
                  Show my week
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ChatInput
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onSend={handleSend}
        onKeyPress={handleKeyPress}
        isListening={isListening}
        onToggleListening={() => setIsListening(!isListening)}
        disabled={isLoading}
      />
      </div>
    </ProtectedRoute>
  )
}
