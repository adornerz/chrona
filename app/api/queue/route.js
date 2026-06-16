import { NextResponse } from 'next/server'
import { getQueueItems } from '@/lib/services/queue-service'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'

export async function GET(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await getQueueItems(auth.userId)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to fetch queue items' }, { status: 500 })
    }

    return NextResponse.json({
      items: result.data || [],
      count: result.data?.length || 0
    })
  } catch (error) {
    console.error('Queue API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
