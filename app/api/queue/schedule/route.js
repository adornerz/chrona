import { NextResponse } from 'next/server'
import { createEvent } from '@/lib/services/events-service'
import { markQueueItemScheduled } from '@/lib/services/queue-service'
import { validateToolCall } from '@/lib/validators/event-validator'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { resolveConflict } from '@/lib/scheduling/conflict'

export async function POST(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { queueItemId, title, start_time, end_time, description, location, force } = body

    if (!queueItemId) {
      return NextResponse.json({ error: 'queueItemId is required' }, { status: 400 })
    }

    const validation = validateToolCall('create_event', { title, start_time, end_time, description, location })
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    if (!force) {
      const check = await resolveConflict(auth.userId, validation.data.start_time, validation.data.end_time)
      if (!check.ok) {
        return NextResponse.json(
          { error: 'conflict', conflict: check.conflict, suggested_slot: check.suggested_slot },
          { status: 409 }
        )
      }
    }

    const eventResult = await createEvent(auth.userId, validation.data)
    if (!eventResult.success) {
      return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
    }

    const markResult = await markQueueItemScheduled(auth.userId, queueItemId, eventResult.data.id)
    if (!markResult.success) {
      console.warn('Event created but failed to mark queue item:', markResult.error)
    }

    return NextResponse.json({ success: true, event: eventResult.data, queue_item: markResult.data })
  } catch (error) {
    console.error('Schedule queue item error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
