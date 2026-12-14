// POST /api/track
// Counts one visit per visitor per day. The server, not the browser, supplies
// the partial IP and approximate location (from Vercel's geolocation headers),
// so visitors can't fake them.
import { adminDb, route, unwrap } from './_lib/server.js'

// Search crawlers, link previews and automated page checks aren't visitors.
const BOT = /bot|crawl|spider|headless|lighthouse|screenshot|preview|externalhit|monitor/i

/** Keeps the network part of an address only: 121.58.250.100 -> 121.58.250.x */
export function maskIp(ip) {
  if (!ip) return null
  if (ip.includes('.')) {
    const parts = ip.split('.')
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.${parts[2]}.x` : null
  }
  if (ip.includes(':')) {
    // IPv6: keep the first 3 groups (the provider's network), drop the device part.
    const groups = ip.split(':').filter(Boolean)
    return groups.length >= 3 ? `${groups.slice(0, 3).join(':')}::x` : null
  }
  return null
}

const header = (req, name) => {
  const v = req.headers[name]
  if (!v) return null
  try {
    return decodeURIComponent(Array.isArray(v) ? v[0] : v).slice(0, 80) || null
  } catch {
    return null
  }
}

export default route(['POST'], async (req, res) => {
  const { session_id, path, referrer } = req.body ?? {}
  if (BOT.test(req.headers['user-agent'] ?? '')) return res.status(204).end()

  const forwarded = header(req, 'x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0].trim() : header(req, 'x-real-ip')

  const db = adminDb()
  // unwrap() makes a database problem an error in the logs instead of a silent "OK".
  unwrap(await db.rpc('track_visit', {
    p_session_id: session_id,
    p_path: path,
    p_referrer: referrer || null,
    p_user_agent: header(req, 'user-agent') ? String(req.headers['user-agent']).slice(0, 300) : null,
    p_ip_masked: maskIp(ip),
    p_country: header(req, 'x-vercel-ip-country'),
    p_region: header(req, 'x-vercel-ip-country-region'),
    p_city: header(req, 'x-vercel-ip-city'),
  }))

  // Now and then, erase location detail older than 90 days.
  if (Math.random() < 0.05) db.rpc('anonymize_old_views').then(() => {}, () => {})

  res.status(204).end()
})
