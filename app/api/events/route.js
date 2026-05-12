import { NextResponse } from 'next/server'
import { getUpcomingEvents } from '@/lib/services/events-service'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const days = parseInt(searchParams.get('days') || '7')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId parameter is required' },
        { status: 400 }
      )
    }

    const result = await getUpcomingEvents(userId, days)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Failed to fetch events', details: result.error },
        { status: 500 }
      )
    }

    return NextResponse.json({
      events: result.data || [],
      count: result.data?.length || 0
    })

  } catch (error) {
    console.error('Events API error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}
