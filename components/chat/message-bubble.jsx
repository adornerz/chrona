import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { AlertCircle, CheckCircle2, Info } from "lucide-react"

export function MessageBubble({ message }) {
  const isUser = message.type === "user"
  const isError = message.isError

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <Avatar size="sm">
        <AvatarFallback className={isError ? 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400' : ''}>
          {isUser ? 'U' : 'C'}
        </AvatarFallback>
      </Avatar>
      
      <div className={`flex flex-col gap-1 max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
            isUser
              ? 'bg-primary text-primary-foreground'
              : isError
              ? 'bg-red-50 text-red-900 border border-red-200 dark:bg-red-900/20 dark:text-red-100 dark:border-red-800'
              : 'bg-muted'
          }`}
        >
          {message.content}
        </div>
        
        <div className="flex items-center gap-2 px-2">
          <span className="text-xs text-muted-foreground">
            {message.timestamp}
          </span>
          
          {message.metadata?.intent && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Info className="h-3 w-3" />
              {message.metadata.intent}
              {message.metadata.confidence && (
                <span className="opacity-70">
                  ({Math.round(message.metadata.confidence * 100)}%)
                </span>
              )}
            </span>
          )}
          
          {message.metadata?.actions && message.metadata.actions.length > 0 && (
            <span className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              {message.metadata.actions.length} action{message.metadata.actions.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
