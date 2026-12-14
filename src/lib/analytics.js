// "Don't count this device": set automatically once the admin signs in on a
// device, so your own visits never inflate the numbers, even when signed out.
const EXCLUDE_KEY = 'analytics-exclude-device'

export function isDeviceExcluded() {
  try {
    return localStorage.getItem(EXCLUDE_KEY) === '1'
  } catch {
    return false
  }
}

export function setDeviceExcluded(excluded) {
  try {
    if (excluded) localStorage.setItem(EXCLUDE_KEY, '1')
    else localStorage.removeItem(EXCLUDE_KEY)
  } catch {
    /* storage unavailable: nothing to remember */
  }
}

/** "iPhone · Safari", "Windows · Chrome"… from a user-agent string. */
export function describeDevice(ua) {
  if (!ua) return ''
  const os = /iPhone/.test(ua) ? 'iPhone'
    : /iPad/.test(ua) ? 'iPad'
    : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X|Macintosh/.test(ua) ? 'Mac'
    : /Linux/.test(ua) ? 'Linux'
    : 'Other'
  const browser = /Edg\//.test(ua) ? 'Edge'
    : /OPR\/|Opera/.test(ua) ? 'Opera'
    : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /FBAN|FBAV/.test(ua) ? 'Facebook app'
    : /Instagram/.test(ua) ? 'Instagram app'
    : /CriOS|Chrome\//.test(ua) ? 'Chrome'
    : /FxiOS|Firefox\//.test(ua) ? 'Firefox'
    : /Safari\//.test(ua) ? 'Safari'
    : ''
  return [os, browser].filter(Boolean).join(' · ')
}

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' })
  } catch {
    return null
  }
})()

/** "🇵🇭 Taguig, Philippines" from a country code and city. */
export function describeLocation(country, city) {
  if (!country) return 'Location not recorded'
  const flag = country.length === 2 ? String.fromCodePoint(...[...country.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0))) : ''
  const name = regionNames?.of(country.toUpperCase()) ?? country
  return `${flag} ${city ? `${city}, ` : ''}${name}`.trim()
}
