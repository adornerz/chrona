"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { motion } from "framer-motion"
import { NavHeader } from "@/components/layout/nav-header"
import { MessageBubble } from "@/components/chat/message-bubble"
import { ChatInput } from "@/components/chat/chat-input"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { useUser } from "@/lib/hooks/use-user"
import { useVoiceCapture } from "@/lib/hooks/use-voice-capture"
import { useSpeechSynthesis } from "@/lib/hooks/use-speech-synthesis"
import { apiFetch } from "@/lib/api/fetch"
import { stripMarkdown } from "@/lib/utils/markdown"
import { Button } from "@/components/ui/button"
import { AlertCircle, Trash2 } from "lucide-react"
import Image from "next/image"

const greeting = {
  id: "greeting",
  type: "assistant",
  content:
    "Hi! I'm Chrona, your AI scheduling assistant. I can help you schedule meetings, manage your calendar, and keep track of tasks. Try saying something like 'Schedule lunch tomorrow at 1pm' or 'What's on my schedule this week?'",
  timestamp: ""
}

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

export default function HomePage() {
  const { userId } = useUser()
  const [messages, setMessages] = useState([greeting])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [error, setError] = useState(null)
  const [conversationMode, setConversationMode] = useState(false)
  const messagesEndRef = useRef(null)

  const conversationModeRef = useRef(false)
  const sendingRef = useRef(false)
  const userIdRef = useRef(userId)
  useEffect(() => {
    userIdRef.current = userId
  }, [userId])

  const startTurnRef = useRef(() => {})

  const { speak, cancel: cancelSpeech, unlock, isSupported: ttsSupported } = useSpeechSynthesis({
    onEnd: () => {
      if (conversationModeRef.current) startTurnRef.current()
    }
  })

  const sendMessage = useCallback(
    async (rawText) => {
      const text = (rawText ?? "").trim()
      if (!text || sendingRef.current || !userIdRef.current) return

      sendingRef.current = true
      setMessages((prev) => [...prev, { id: Date.now(), type: "user", content: text, timestamp: nowLabel() }])
      setInputValue("")
      setIsLoading(true)
      setError(null)

      try {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
        const response = await apiFetch("/api/chat", { method: "POST", body: JSON.stringify({ message: text, timezone }) })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || "Failed to get response")

        const replyText = data.message || "I processed your request."
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            type: "assistant",
            content: replyText,
            timestamp: nowLabel(),
            metadata: {
              intent: data.debug?.intent,
              actions: data.actions_executed || [],
              warnings: data.warnings || []
            }
          }
        ])

        if ((data.actions_executed || []).length > 0) {
          window.dispatchEvent(new Event("chrona-refresh"))
        }

        if (conversationModeRef.current) {
          // Strip markdown so TTS speaks the words, not the syntax (e.g. "**").
          if (ttsSupported) speak(stripMarkdown(replyText)) // mic reopens on TTS end
          else startTurnRef.current()
        }
      } catch (err) {
        console.error("Chat error:", err)
        setError(err.message)
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            type: "assistant",
            content: `I'm sorry, I encountered an error: ${err.message}. Please try again.`,
            timestamp: nowLabel(),
            isError: true
          }
        ])
        if (conversationModeRef.current) startTurnRef.current()
      } finally {
        setIsLoading(false)
        sendingRef.current = false
      }
    },
    [speak, ttsSupported]
  )

  // Receives a recorded audio file, transcribes it server-side, then routes the
  // text either into the input (one-shot) or straight to send (conversation).
  const handleAudio = useCallback(
    async (file) => {
      if (!file) {
        if (conversationModeRef.current && !sendingRef.current) startTurnRef.current()
        return
      }
      setIsTranscribing(true)
      try {
        const form = new FormData()
        form.append("audio", file)
        const res = await apiFetch("/api/transcribe", { method: "POST", body: form })
        const data = await res.json()
        const text = (data.text || "").trim()
        if (!res.ok) throw new Error(data.error || "Transcription failed")

        if (text) {
          if (conversationModeRef.current) sendMessage(text)
          else setInputValue(text)
        } else if (conversationModeRef.current) {
          startTurnRef.current() // heard nothing — keep listening
        }
      } catch (err) {
        console.error("Transcribe error:", err)
        setError(err.message)
        if (conversationModeRef.current) startTurnRef.current()
      } finally {
        setIsTranscribing(false)
      }
    },
    [sendMessage]
  )

  const { isSupported: voiceSupported, isRecording, start: startRec, stop: stopRec } = useVoiceCapture({
    onResult: handleAudio
  })

  useEffect(() => {
    startTurnRef.current = () => {
      if (conversationModeRef.current && !sendingRef.current) startRec({ autoStop: true })
    }
  }, [startRec])

  const toggleMic = useCallback(() => {
    if (isRecording) stopRec()
    else startRec({ autoStop: false })
  }, [isRecording, startRec, stopRec])

  const toggleConversation = useCallback(() => {
    setConversationMode((prev) => {
      const next = !prev
      conversationModeRef.current = next
      if (next) {
        unlock()
        startRec({ autoStop: true })
      } else {
        stopRec()
        cancelSpeech()
      }
      return next
    })
  }, [startRec, stopRec, cancelSpeech, unlock])

  const clearChat = useCallback(async () => {
    if (sendingRef.current) return
    if (!window.confirm("Clear this conversation? This can't be undone.")) return

    // Tear down any in-flight voice/speech so nothing reopens the mic mid-clear.
    if (conversationModeRef.current) {
      conversationModeRef.current = false
      setConversationMode(false)
      stopRec()
      cancelSpeech()
    }

    setMessages([greeting])
    setError(null)

    try {
      await apiFetch("/api/chat/history", { method: "DELETE" })
    } catch (err) {
      console.error("Clear chat error:", err)
      setError("Couldn't clear the conversation on the server. It may reappear on reload.")
    }
  }, [stopRec, cancelSpeech])

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load persisted conversation history on mount.
  useEffect(() => {
    if (!userId) return
    let cancelled = false

    async function loadHistory() {
      try {
        const res = await apiFetch("/api/chat/history")
        if (!res.ok) return
        const data = await res.json()
        if (cancelled || !data.messages?.length) return

        const restored = data.messages
          .filter((m) => m.role !== "system")
          .map((m) => ({
            id: m.id,
            type: m.role === "user" ? "user" : "assistant",
            content: m.content,
            timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            metadata: {
              intent: m.metadata?.intent,
              actions: m.metadata?.actions || [],
              warnings: m.metadata?.warnings || []
            }
          }))
        setMessages([greeting, ...restored])
      } catch {
        // non-fatal: fall back to the greeting only
      }
    }

    loadHistory()
    return () => {
      cancelled = true
    }
  }, [userId])

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage(inputValue)
    }
  }

  return (
    <ProtectedRoute>
      <div className="flex h-dvh flex-col bg-background">
        <NavHeader />

        <div className="flex-1 overflow-y-auto">
          {messages.length > 1 && (
            <div className="sticky top-0 z-10 flex justify-end border-b border-border/50 bg-background/80 px-4 py-2 backdrop-blur">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearChat}
                disabled={isLoading}
                className="text-muted-foreground hover:text-destructive"
                title="Clear this conversation"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Clear chat
              </Button>
            </div>
          )}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="mx-auto max-w-3xl px-4 py-8"
          >
            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Connection Error</h3>
                    <p className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>
                  </div>
                  <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800 dark:text-red-400">
                    ×
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-6">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}

              {isLoading && (
                <div className="flex gap-3">
                  <Image
                    src="/logo.png"
                    alt="Chrona"
                    width={32}
                    height={32}
                    className="h-8 w-8 rounded-full object-cover animate-pulse"
                  />
                  <div className="flex items-center gap-1 rounded-2xl bg-muted px-4 py-2.5">
                    <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </motion.div>
        </div>

        <ChatInput
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onSend={() => sendMessage(inputValue)}
          onKeyPress={handleKeyPress}
          isListening={isRecording}
          isTranscribing={isTranscribing}
          onToggleListening={toggleMic}
          micSupported={voiceSupported}
          conversationSupported={voiceSupported}
          conversationMode={conversationMode}
          onToggleConversation={toggleConversation}
          disabled={isLoading}
        />
      </div>
    </ProtectedRoute>
  )
}
