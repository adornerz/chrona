import { supabaseAdmin } from '../supabase/client.js'

export function checkSupabaseAdmin() {
  if (!supabaseAdmin) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not configured. This key is required for backend API operations. ' +
      'Please add it to your .env.local file. You can find it in: ' +
      'Supabase Dashboard → Settings → API → service_role key (secret)'
    )
  }
  return supabaseAdmin
}
