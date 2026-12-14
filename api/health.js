// GET /api/health
// Admin only: says whether the server can reach the database with its secret
// key, and what to fix if it can't. Never returns the key or any part of it.
import { createClient } from '@supabase/supabase-js'
import { adminDb, env, HttpError, keyProblem, route } from './_lib/server.js'

/** The database's own is_admin() decides, using the caller's signed-in session. */
async function requireAdmin(req) {
  const authorization = req.headers.authorization ?? ''
  const url = env('SUPABASE_URL') || env('VITE_SUPABASE_URL')
  const anonKey = env('VITE_SUPABASE_ANON_KEY')
  if (!authorization.startsWith('Bearer ') || !url || !anonKey) throw new HttpError(401, 'Sign in as the admin first.')
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } },
  })
  const { data, error } = await client.rpc('is_admin')
  if (error || data !== true) throw new HttpError(401, 'Sign in as the admin first.')
}

export default route(['GET'], async (req, res) => {
  await requireAdmin(req)
  res.setHeader('Cache-Control', 'no-store')

  const problem = keyProblem()
  if (problem) return res.status(200).json({ ok: false, message: problem })

  // Read-only call that only the secret key may make.
  const { error } = await adminDb().rpc('comment_notice', { p_comment_id: '00000000-0000-0000-0000-000000000000' })
  if (error) {
    const rejected = /api key|jwt|permission denied/i.test(error.message ?? '') || error.code === '42501'
    return res.status(200).json({
      ok: false,
      message: rejected
        ? 'Supabase rejected SUPABASE_SERVICE_ROLE_KEY. It may belong to another project or have been deleted. Copy the secret key again.'
        : `The server could not reach the database: ${error.message}`,
    })
  }

  const missing = ['BREVO_API_KEY', 'BREVO_SENDER_EMAIL'].filter((name) => !env(name))
  if (missing.length) return res.status(200).json({ ok: false, message: `Visits work, but comment emails need: ${missing.join(', ')}.` })

  return res.status(200).json({ ok: true })
})
