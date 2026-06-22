"use client"

import { motion } from "framer-motion"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Info } from "lucide-react"
import { ActionCard, WarningCard } from "@/components/chat/action-card"
import { MarkdownMessage } from "@/components/chat/markdown-message"

export function MessageBubble({ message }) {
  const isUser = message.type === "user"
  const isError = message.isError
  const actions = message.metadata?.actions || []
  const warnings = message.metadata?.warnings || []

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      <Avatar size="sm">
        {!isUser && !isError && <AvatarImage src="/logo.png" alt="Chrona" />}
        <AvatarFallback className={isError ? 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400' : ''}>
          {isUser ? 'U' : 'C'}
        </AvatarFallback>
      </Avatar>

      <div className={`flex flex-col gap-2 max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        {message.content && (
          <div
            className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              isUser
                ? 'bg-primary text-primary-foreground whitespace-pre-line'
                : isError
                ? 'whitespace-pre-line border border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-900/20 dark:text-red-100'
                : 'bg-muted'
            }`}
          >
            {isUser || isError ? message.content : <MarkdownMessage content={message.content} />}
          </div>
        )}

        {(actions.length > 0 || warnings.length > 0) && (
          <div className="flex w-full max-w-sm flex-col gap-2">
            {actions.map((action, i) => (
              <ActionCard key={`a-${i}`} action={action} />
            ))}
            {warnings.map((warning, i) => (
              <WarningCard key={`w-${i}`} text={warning} />
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 px-2">
          <span className="text-xs text-muted-foreground">{message.timestamp}</span>
          {message.metadata?.intent && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Info className="h-3 w-3" />
              {message.metadata.intent}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  )
}
