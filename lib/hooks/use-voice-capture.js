"use client"

import { useEffect, useRef, useState, useCallback } from "react"

// Preferred recording formats, in order. iOS Safari supports audio/mp4; Chrome/
// Firefox prefer webm. OpenAI's transcription accepts all of these.
const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac", "audio/ogg"]

function pickMimeType() {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return ""
  return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t)) || ""
}

function extFor(mime = "") {
  if (mime.includes("webm")) return "webm"
  if (mime.includes("mp4")) return "mp4"
  if (mime.includes("aac")) return "m4a"
  if (mime.includes("ogg")) return "ogg"
  return "webm"
}

/**
 * Records mic audio via MediaRecorder and hands back a File when recording stops
 * (manually or, with autoStop, after a pause). Works on iOS Safari in a secure
 * context — unlike the Web Speech API. The page transcribes the file server-side.
 *
 * onResult(file | null) — null when nothing usable was captured.
 */
export function useVoiceCapture({ onResult, silenceMs = 1600, maxMs = 20000 } = {}) {
  const [isSupported, setIsSupported] = useState(false)
  const [isRecording, setIsRecording] = useState(false)

  const onResultRef = useRef(onResult)
  useEffect(() => {
    onResultRef.current = onResult
  }, [onResult])

  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const audioCtxRef = useRef(null)
  const rafRef = useRef(0)
  const maxTimerRef = useRef(0)

  useEffect(() => {
    setIsSupported(
      typeof window !== "undefined" &&
        typeof MediaRecorder !== "undefined" &&
        !!navigator.mediaDevices?.getUserMedia
    )
  }, [])

  const cleanup = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    clearTimeout(maxTimerRef.current)
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== "inactive") {
      recorder.stop()
    }
  }, [])

  // Monitors mic volume; once speech is heard, stops after `silenceMs` of quiet.
  const monitorSilence = useCallback(
    (stream) => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        const ctx = new AudioCtx()
        audioCtxRef.current = ctx
        ctx.resume?.()
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 512
        source.connect(analyser)
        const data = new Uint8Array(analyser.fftSize)

        let sawSpeech = false
        let silenceStart = null

        const tick = () => {
          analyser.getByteTimeDomainData(data)
          let sum = 0
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128
            sum += v * v
          }
          const rms = Math.sqrt(sum / data.length)

          if (rms > 0.04) {
            sawSpeech = true
            silenceStart = null
          } else if (sawSpeech) {
            if (silenceStart == null) silenceStart = performance.now()
            else if (performance.now() - silenceStart > silenceMs) {
              stop()
              return
            }
          }
          rafRef.current = requestAnimationFrame(tick)
        }
        rafRef.current = requestAnimationFrame(tick)
      } catch {
        // Silence detection unavailable — rely on manual stop / max timer.
      }
    },
    [silenceMs, stop]
  )

  const start = useCallback(
    async ({ autoStop = false } = {}) => {
      if (recorderRef.current && recorderRef.current.state === "recording") return
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        streamRef.current = stream
        const mimeType = pickMimeType()
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
        recorderRef.current = recorder
        chunksRef.current = []

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
        }
        recorder.onstop = () => {
          cleanup()
          setIsRecording(false)
          const type = recorder.mimeType || mimeType || "audio/webm"
          const blob = new Blob(chunksRef.current, { type })
          chunksRef.current = []
          if (blob.size < 800) {
            onResultRef.current?.(null)
            return
          }
          const file = new File([blob], `audio.${extFor(type)}`, { type })
          onResultRef.current?.(file)
        }

        recorder.start()
        setIsRecording(true)
        maxTimerRef.current = setTimeout(stop, maxMs)
        if (autoStop) monitorSilence(stream)
      } catch (err) {
        console.error("Mic error:", err)
        cleanup()
        setIsRecording(false)
        onResultRef.current?.(null)
      }
    },
    [cleanup, maxMs, monitorSilence, stop]
  )

  useEffect(() => () => cleanup(), [cleanup])

  return { isSupported, isRecording, start, stop }
}
