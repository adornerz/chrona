"use client"

import { supabase } from '@/lib/supabase/client'

/**
 * fetch wrapper that attaches the current Supabase access token as a Bearer
 * token. All authenticated API calls from the browser should use this so the
 * server can derive identity from the verified token instead of a client-
 * supplied userId.
 */
export async function apiFetch(url, options = {}) {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token

  const headers = new Headers(options.headers || {})
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  // Only set JSON content-type for string bodies — let the browser set the
  // multipart boundary for FormData (audio uploads).
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  return fetch(url, { ...options, headers })
}
