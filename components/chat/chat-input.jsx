"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Mic, Send, AudioLines, Loader2 } from "lucide-react"

export function ChatInput({
  value,
  onChange,
  onSend,
  onKeyPress,
  isListening,
  isTranscribing = false,
  onToggleListening,
  micSupported = false,
  conversationSupported = false,
  conversationMode = false,
  onToggleConversation,
  disabled = false
}) {
  return (
    <div className="border-t border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto max-w-3xl px-4 py-4">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <Input
              value={value}
              onChange={onChange}
              onKeyPress={onKeyPress}
              placeholder={
                conversationMode
                  ? "Conversation mode — just speak…"
                  : isTranscribing
                  ? "Transcribing…"
                  : isListening
                  ? "Recording…"
                  : "Ask Chrona anything..."
              }
              className="h-11 pr-12 resize-none"
              disabled={disabled || conversationMode}
            />
          </div>

          {conversationSupported && (
            <Button
              variant={conversationMode ? "default" : "outline"}
              size="icon"
              className={`h-11 w-11 ${conversationMode ? "animate-pulse" : ""}`}
              onClick={onToggleConversation}
              title={conversationMode ? "Exit hands-free conversation" : "Start hands-free conversation"}
            >
              <AudioLines className="h-4 w-4" />
            </Button>
          )}

          {micSupported && !conversationMode && (
            <Button
              variant={isListening ? "default" : "outline"}
              size="icon"
              className={`h-11 w-11 ${isListening ? "animate-pulse" : ""}`}
              onClick={onToggleListening}
              disabled={disabled || isTranscribing}
              title={isListening ? "Stop recording" : "Speak"}
            >
              {isTranscribing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
            </Button>
          )}

          {!conversationMode && (
            <Button
              size="icon"
              className="h-11 w-11"
              onClick={onSend}
              disabled={!value.trim() || disabled}
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground mt-2 text-center">
          Chrona can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  )
}
