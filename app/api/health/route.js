import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/client'
import { openai } from '@/lib/ai/openai-client'

export async function GET() {
  const checks = {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    services: {}
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('ai_sessions')
      .select('id')
      .limit(1)

    checks.services.supabase = {
      status: error ? 'error' : 'connected',
      error: error?.message
    }
  } catch (error) {
    checks.services.supabase = {
      status: 'error',
      error: error.message
    }
  }

  try {
    await openai.models.list()
    checks.services.openai = {
      status: 'connected'
    }
  } catch (error) {
    checks.services.openai = {
      status: 'error',
      error: error.message
    }
  }

  const allHealthy = Object.values(checks.services).every(
    service => service.status === 'connected'
  )

  if (!allHealthy) {
    checks.status = 'degraded'
  }

  return NextResponse.json(checks, {
    status: allHealthy ? 200 : 503
  })
}
