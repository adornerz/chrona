import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { getUserPreferences, updateUserPreferences } from '@/lib/services/ai-service'
import { z } from 'zod'

const preferencesSchema = z.object({
  timezone: z.string().max(100).optional(),
  work_hours_start: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  work_hours_end: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  default_event_duration: z.number().int().min(5).max(480).optional(),
  preferences: z.record(z.string(), z.any()).optional()
})

export async function GET(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await getUserPreferences(auth.userId)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to load preferences' }, { status: 500 })
    }

    return NextResponse.json({ preferences: result.data })
  } catch (error) {
    console.error('Get preferences error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = preferencesSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid preferences' }, { status: 400 })
    }

    const result = await updateUserPreferences(auth.userId, parsed.data)
    if (!result.success) {
      return NextResponse.json({ error: 'Failed to save preferences' }, { status: 500 })
    }

    return NextResponse.json({ success: true, preferences: result.data })
  } catch (error) {
    console.error('Update preferences error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
