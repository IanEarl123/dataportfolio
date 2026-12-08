import { useEffect } from 'react'
import { getSessionId } from '../lib/session'
import { isDeviceExcluded, setDeviceExcluded } from '../lib/analytics'
import { useAuth } from '../context/AuthContext'

let tracked = false

// Only count where visitors came from outside the site (LinkedIn, Google…).
function externalReferrer() {
  try {
    const ref = document.referrer && new URL(document.referrer)
    return ref && ref.host !== window.location.host ? document.referrer : null
  } catch {
    return null
  }
}

/**
 * Records a visit once per page load; the server counts each visitor once a day.
 * The admin is never counted: signing in marks this device as excluded for good.
 */
export function useTrackView() {
  const { isAdmin, loading } = useAuth()

  useEffect(() => {
    if (isAdmin) setDeviceExcluded(true)
  }, [isAdmin])

  useEffect(() => {
    if (loading || tracked) return
    tracked = true
    if (isAdmin || isDeviceExcluded()) return

    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        session_id: getSessionId(),
        path: window.location.pathname,
        referrer: externalReferrer(),
      }),
    }).catch(() => {})
  }, [loading, isAdmin])
}
