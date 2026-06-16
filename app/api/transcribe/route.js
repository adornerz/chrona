import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'
import { rateLimit } from '@/lib/utils/rate-limit'
import { transcribeAudio } from '@/lib/ai/openai-client'

export async function POST(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const limit = rateLimit(`transcribe:${auth.userId}`, { limit: 40, windowMs: 60_000 })
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    const form = await request.formData()
    const audio = form.get('audio')
    if (!audio || typeof audio === 'string') {
      return NextResponse.json({ error: 'No audio provided' }, { status: 400 })
    }

    const buffer = Buffer.from(await audio.arrayBuffer())
    if (buffer.length < 800) {
      // Too short to contain speech — treat as empty rather than calling the API.
      return NextResponse.json({ text: '' })
    }

    const result = await transcribeAudio(buffer, audio.name || 'audio.webm', audio.type)
    if (!result.success) {
      return NextResponse.json({ error: 'Transcription failed' }, { status: 502 })
    }

    return NextResponse.json({ text: result.text })
  } catch (error) {
    console.error('Transcribe route error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
