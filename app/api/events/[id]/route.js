import { NextResponse } from 'next/server'
import { updateEvent, deleteEvent, getEventById } from '@/lib/services/events-service'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { validateToolCall } from '@/lib/validators/event-validator'
import { resolveConflict } from '@/lib/scheduling/conflict'

export async function PATCH(request, { params }) {
  try {
    const { id } = await params
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { force, ...updates } = body

    const validation = validateToolCall('update_event', { event_id: id, ...updates })
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    // Resolve the would-be times so we can conflict-check a partial update.
    const { event_id, ...fields } = validation.data
    if (!force && (fields.start_time || fields.end_time)) {
      const existing = await getEventById(auth.userId, id)
      if (existing.success && existing.data) {
        const start = fields.start_time || existing.data.start_time
        const end = fields.end_time || existing.data.end_time
        const check = await resolveConflict(auth.userId, start, end, { excludeEventId: id })
        if (!check.ok) {
          return NextResponse.json(
            { error: 'conflict', conflict: check.conflict, suggested_slot: check.suggested_slot },
            { status: 409 }
          )
        }
      }
    }

    const result = await updateEvent(auth.userId, id, fields)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to update event' }, { status: 500 })
    }

    return NextResponse.json({ success: true, event: result.data })
  } catch (error) {
    console.error('Update event error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await deleteEvent(auth.userId, id)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete event error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
