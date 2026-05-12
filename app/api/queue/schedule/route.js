import { NextResponse } from 'next/server'
import { createEvent } from '@/lib/services/events-service'
import { markQueueItemScheduled } from '@/lib/services/queue-service'
import { validateToolCall } from '@/lib/validators/event-validator'

export async function POST(request) {
  try {
    const body = await request.json()
    const { userId, queueItemId, title, start_time, end_time, description, location } = body

    if (!userId || !queueItemId) {
      return NextResponse.json(
        { error: 'userId and queueItemId are required' },
        { status: 400 }
      )
    }

    const eventData = {
      title,
      start_time,
      end_time,
      description,
      location
    }

    const validation = validateToolCall('create_event', eventData)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error },
        { status: 400 }
      )
    }

    const eventResult = await createEvent(userId, validation.data)

    if (!eventResult.success) {
      return NextResponse.json(
        { error: 'Failed to create event', details: eventResult.error },
        { status: 500 }
      )
    }

    const markResult = await markQueueItemScheduled(userId, queueItemId, eventResult.data.id)

    if (!markResult.success) {
      console.warn('Event created but failed to mark queue item:', markResult.error)
    }

    return NextResponse.json({
      success: true,
      event: eventResult.data,
      queue_item: markResult.data
    })

  } catch (error) {
    console.error('Schedule queue item error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}
