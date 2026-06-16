import { NextResponse } from 'next/server'
import { deleteQueueItem, updateQueueItem, markQueueItemScheduled } from '@/lib/services/queue-service'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { z } from 'zod'

const queueUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  duration_minutes: z.number().int().min(1).max(480).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().max(1000).nullable().optional(),
  suggested_time: z.string().nullable().optional()
})

export async function DELETE(request, { params }) {
  try {
    const { id } = await params
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await deleteQueueItem(auth.userId, id)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to delete queue item' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete queue item error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    // Mark-scheduled action (used by the chat auto-match / schedule flow).
    if (body.action === 'mark_scheduled' && body.eventId) {
      const result = await markQueueItemScheduled(auth.userId, id, body.eventId)
      if (!result.success) {
        return NextResponse.json({ error: 'Failed to mark as scheduled' }, { status: 500 })
      }
      return NextResponse.json({ success: true, data: result.data })
    }

    // Field updates (edit dialog).
    const parsed = queueUpdateSchema.safeParse(body)
    if (!parsed.success || Object.keys(parsed.data).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
    }

    const result = await updateQueueItem(auth.userId, id, parsed.data)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to update queue item' }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data })
  } catch (error) {
    console.error('Update queue item error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
