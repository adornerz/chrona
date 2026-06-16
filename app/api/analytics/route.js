import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/client'
import { getUserFromRequest } from '@/lib/auth/get-user-from-request'

export async function GET(request) {
  try {
    const auth = await getUserFromRequest(request)
    if (!auth.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const userId = auth.userId

    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '7')

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const { data: sessions, error: sessionError } = await supabaseAdmin
      .from('ai_sessions')
      .select('id')
      .eq('user_id', userId)

    if (sessionError) {
      throw sessionError
    }

    const sessionIds = sessions.map(s => s.id)

    if (sessionIds.length === 0) {
      return NextResponse.json({
        period_days: days,
        total_actions: 0,
        success_rate: 0,
        intent_breakdown: {},
        tool_usage: {},
        validation_failures: 0,
        execution_failures: 0
      })
    }

    const { data: actions, error: actionsError } = await supabaseAdmin
      .from('ai_actions')
      .select('*')
      .in('session_id', sessionIds)
      .gte('created_at', startDate.toISOString())

    if (actionsError) {
      throw actionsError
    }

    const totalActions = actions.length
    const successfulActions = actions.filter(a => a.status === 'success').length
    const successRate = totalActions > 0 
      ? ((successfulActions / totalActions) * 100).toFixed(2) 
      : 0

    const intentBreakdown = actions.reduce((acc, action) => {
      const intent = action.detected_intent
      if (!acc[intent]) {
        acc[intent] = {
          count: 0,
          avg_confidence: 0,
          total_confidence: 0
        }
      }
      acc[intent].count++
      acc[intent].total_confidence += action.intent_confidence || 0
      acc[intent].avg_confidence = (acc[intent].total_confidence / acc[intent].count).toFixed(3)
      return acc
    }, {})

    const toolUsage = actions.reduce((acc, action) => {
      if (action.tool_name) {
        if (!acc[action.tool_name]) {
          acc[action.tool_name] = {
            total: 0,
            success: 0,
            validation_failed: 0,
            execution_failed: 0
          }
        }
        acc[action.tool_name].total++
        acc[action.tool_name][action.status]++
      }
      return acc
    }, {})

    const validationFailures = actions.filter(
      a => a.status === 'validation_failed'
    ).length

    const executionFailures = actions.filter(
      a => a.status === 'execution_failed'
    ).length

    const recentErrors = actions
      .filter(a => a.status !== 'success' && a.error_message)
      .slice(-10)
      .map(a => ({
        timestamp: a.created_at,
        intent: a.detected_intent,
        tool: a.tool_name,
        error: a.error_message
      }))

    return NextResponse.json({
      period_days: days,
      total_actions: totalActions,
      successful_actions: successfulActions,
      success_rate: parseFloat(successRate),
      intent_breakdown: intentBreakdown,
      tool_usage: toolUsage,
      validation_failures: validationFailures,
      execution_failures: executionFailures,
      recent_errors: recentErrors
    })

  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
  }
}
