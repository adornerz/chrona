import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Mic, Send } from "lucide-react"

export function ChatInput({ 
  value, 
  onChange, 
  onSend, 
  onKeyPress,
  isListening,
  onToggleListening,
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
              placeholder="Ask Chrona anything..."
              className="h-11 pr-12 resize-none"
              disabled={disabled}
            />
          </div>
          
            <Button
              variant={isListening ? "default" : "outline"}
              size="icon"
              className="h-11 w-11"
              onClick={onToggleListening}
              disabled={disabled}
            >
              <Mic className="h-4 w-4" />
            </Button>
            
            <Button
              size="icon"
              className="h-11 w-11"
              onClick={onSend}
              disabled={!value.trim() || disabled}
            >
              <Send className="h-4 w-4" />
            </Button>
        </div>
        
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Chrona can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  )
}
