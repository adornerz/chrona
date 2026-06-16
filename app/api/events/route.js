import { NextResponse } from 'next/server'
import { getUpcomingEvents, getEventsAround, createEvent } from '@/lib/services/events-service'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { validateToolCall } from '@/lib/validators/event-validator'
import { resolveConflict } from '@/lib/scheduling/conflict'

export async function GET(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')

    // Include recent-past events so the calendar/week view can render them too.
    const result = await getEventsAround(auth.userId, 7, days)

    if (!result.success) {
      console.error('Failed to fetch events:', result.error)
      return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 })
    }

    return NextResponse.json({
      events: result.data || [],
      count: result.data?.length || 0
    })
  } catch (error) {
    console.error('Events API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { force, ...eventData } = body

    const validation = validateToolCall('create_event', eventData)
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

    const result = await createEvent(auth.userId, validation.data)
    if (!result.success) {
      console.error('Failed to create event:', result.error)
      return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
    }

    return NextResponse.json({ success: true, event: result.data }, { status: 201 })
  } catch (error) {
    console.error('Create event error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
