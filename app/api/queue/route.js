import { NextResponse } from 'next/server'
import { getQueueItems } from '@/lib/services/queue-service'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId parameter is required' },
        { status: 400 }
      )
    }

    const result = await getQueueItems(userId)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Failed to fetch queue items', details: result.error },
        { status: 500 }
      )
    }

    return NextResponse.json({
      items: result.data || [],
      count: result.data?.length || 0
    })

  } catch (error) {
    console.error('Queue API error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}
