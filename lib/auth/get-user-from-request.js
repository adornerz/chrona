import { supabaseAdmin } from '../supabase/client.js'

/**
 * Verifies the Supabase access token on an incoming API request and returns the
 * authenticated user. Never trust a userId supplied in the request body/query —
 * derive identity from the verified token instead.
 *
 * @returns {Promise<{success: true, userId: string, user: object} | {success: false, error: string}>}
 */
export async function getUserFromRequest(request) {
  try {
    const authHeader =
      request.headers.get('authorization') || request.headers.get('Authorization')

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { success: false, error: 'Missing authorization token' }
    }

    if (!supabaseAdmin) {
      return { success: false, error: 'Server auth is not configured' }
    }

    const token = authHeader.slice('Bearer '.length).trim()
    const { data, error } = await supabaseAdmin.auth.getUser(token)

    if (error || !data?.user) {
      return { success: false, error: 'Invalid or expired token' }
    }

    return { success: true, userId: data.user.id, user: data.user }
  } catch (error) {
    console.error('Error verifying request user:', error)
    return { success: false, error: 'Failed to verify token' }
  }
}
