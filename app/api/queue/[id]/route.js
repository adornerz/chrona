import { NextResponse } from 'next/server'
import { deleteQueueItem, markQueueItemScheduled } from '@/lib/services/queue-service'

export async function DELETE(request, { params }) {
  try {
    const { id } = params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId parameter is required' },
        { status: 400 }
      )
    }

    const result = await deleteQueueItem(userId, id)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Failed to delete queue item', details: result.error },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Delete queue item error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = params
    const body = await request.json()
    const { userId, action, eventId } = body

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      )
    }

    if (action === 'mark_scheduled' && eventId) {
      const result = await markQueueItemScheduled(userId, id, eventId)

      if (!result.success) {
        return NextResponse.json(
          { error: 'Failed to mark as scheduled', details: result.error },
          { status: 500 }
        )
      }

      return NextResponse.json({ success: true, data: result.data })
    }

    return NextResponse.json(
      { error: 'Invalid action or missing parameters' },
      { status: 400 }
    )

  } catch (error) {
    console.error('Update queue item error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}
