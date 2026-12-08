import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// Shown once per browser. Bump the version to show it again to everyone.
const SEEN_KEY = 'refresh-notice-v1'
const MESSAGE = 'If any section or details disappear, just refresh the page.'
const SHOW_AFTER_MS = 1200
const VISIBLE_MS = 14000

function alreadySeen() {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* storage unavailable: it may show again next visit */
  }
}

/** Types the message out letter by letter. */
function useTyped(text, active, speed = 22) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!active) return
    if (count >= text.length) return
    const t = setTimeout(() => setCount((c) => c + 1), speed)
    return () => clearTimeout(t)
  }, [active, count, text, speed])
  return text.slice(0, count)
}

/** A one-time, terminal-styled notice telling visitors to refresh if something disappears. */
export default function RefreshNotice() {
  const [open, setOpen] = useState(false)
  const typed = useTyped(MESSAGE, open)

  useEffect(() => {
    if (alreadySeen()) return
    const show = setTimeout(() => setOpen(true), SHOW_AFTER_MS)
    return () => clearTimeout(show)
  }, [])

  useEffect(() => {
    if (!open) return
    markSeen()
    const hide = setTimeout(() => setOpen(false), VISIBLE_MS)
    return () => clearTimeout(hide)
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -24, scale: 0.92, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -16, scale: 0.95, filter: 'blur(4px)' }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="fixed left-4 right-4 top-[4.5rem] z-[300] sm:left-auto sm:w-[22rem] lg:right-6 lg:top-6"
        >
          {/* Glowing border: a slowly turning neon gradient behind the card */}
          <div className="relative overflow-hidden rounded-2xl p-px">
            <motion.div
              aria-hidden="true"
              className="absolute -inset-[60%]"
              style={{ background: 'conic-gradient(from 0deg, transparent 0deg, rgb(var(--accent)) 70deg, rgb(var(--cyan)) 140deg, transparent 220deg)' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            />
            <div className="relative rounded-[15px] bg-surface p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <div className="terminal-dots" aria-hidden="true">
                  <span className="bg-red-500/80" />
                  <span className="bg-amber-400/80" />
                  <span className="bg-accent/80" />
                </div>
                <span className="font-mono text-[10px] text-ink3">notice.log</span>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Dismiss notice"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-ink3 transition-colors hover:bg-raised hover:text-ink"
                >
                  <i className="fa-solid fa-xmark text-xs" />
                </button>
              </div>

              <div className="flex gap-3">
                <motion.div
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.25 }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent-ink ring-1 ring-accent-ink/40"
                >
                  <motion.i
                    className="fa-solid fa-rotate-right"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.2 }}
                  />
                </motion.div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-ink">Quick tip</p>
                  <p className="mt-1 min-h-[2.5rem] font-mono text-xs leading-relaxed text-ink2" aria-label={MESSAGE}>
                    <span className="text-accent-ink">&gt; </span>
                    <span className="caret">{typed}</span>
                  </p>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-3 flex justify-end gap-2"
              >
                <button onClick={() => setOpen(false)} className="btn-ghost px-3 py-1.5 text-xs">
                  Got it
                </button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => window.location.reload()}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  <i className="fa-solid fa-rotate-right" /> Refresh now
                </motion.button>
              </motion.div>

              {/* Time left before it tucks itself away */}
              <motion.span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-gradient-to-r from-accent to-cyan"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: VISIBLE_MS / 1000, ease: 'linear' }}
              />
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
