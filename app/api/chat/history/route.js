import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { createOrGetSession, getRecentMessages, clearActiveSessions } from '@/lib/services/ai-service'

export async function GET(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const sessionResult = await createOrGetSession(auth.userId)
    if (!sessionResult.success) {
      return NextResponse.json({ error: 'Failed to load session' }, { status: 500 })
    }

    const messagesResult = await getRecentMessages(sessionResult.data.id, 50)
    const messages = messagesResult.success ? messagesResult.data : []

    return NextResponse.json({
      session_id: sessionResult.data.id,
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        metadata: m.metadata || {},
        created_at: m.created_at
      }))
    })
  } catch (error) {
    console.error('Chat history error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await clearActiveSessions(auth.userId)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to clear chat' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Clear chat error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
