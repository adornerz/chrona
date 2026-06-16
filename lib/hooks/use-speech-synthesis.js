"use client"

import { useEffect, useRef, useState, useCallback } from "react"

/**
 * Wrapper around the Web Speech *synthesis* API (text-to-speech). `isSupported`
 * is false where unavailable so callers can degrade gracefully. onEnd fires when
 * an utterance finishes (used to re-open the mic in conversation mode).
 */
export function useSpeechSynthesis({ onEnd } = {}) {
  const [isSupported, setIsSupported] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const onEndRef = useRef(onEnd)

  useEffect(() => {
    onEndRef.current = onEnd
  }, [onEnd])

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setIsSupported(true)
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const speak = useCallback((text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.02
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => {
      setIsSpeaking(false)
      onEndRef.current?.()
    }
    utterance.onerror = () => {
      setIsSpeaking(false)
      onEndRef.current?.()
    }
    window.speechSynthesis.speak(utterance)
  }, [])

  const cancel = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }, [])

  // iOS only allows speechSynthesis after a user gesture. Call this from a tap
  // (e.g. entering conversation mode) to "unlock" later programmatic speech.
  const unlock = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    try {
      const u = new SpeechSynthesisUtterance("")
      u.volume = 0
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }, [])

  return { isSupported, isSpeaking, speak, cancel, unlock }
}
