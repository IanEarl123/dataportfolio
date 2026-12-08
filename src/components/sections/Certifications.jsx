import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useCollection } from '../../hooks/useCollection'
import { usePageMeta } from '../../hooks/usePageMeta'
import { formatDate } from '../../lib/format'
import SectionHeading from '../ui/SectionHeading'
import FilterChips from '../ui/FilterChips'
import { EmptyState, SkeletonGrid } from '../ui/States'
import Modal from '../ui/Modal'

const UNSORTED = 'other'
const PINNED = 'pinned'
// A slight, fixed tilt per card gives the "pinned to a board" look; hover straightens it.
const TILTS = [-2.2, 1.6, -1.1, 2, -1.6, 1.2, -0.8, 1.8]
const GRID = 'grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

function CertCard({ cert, index, onOpen }) {
  const tilt = TILTS[index % TILTS.length]

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(cert)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(cert))}
      initial={{ opacity: 0, y: 18, rotate: 0 }}
      whileInView={{ opacity: 1, y: 0, rotate: tilt }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: 'spring', stiffness: 220, damping: 22, delay: Math.min(index * 0.05, 0.3) }}
      whileHover={{ rotate: 0, y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`group relative flex h-full cursor-pointer flex-col items-center rounded-2xl border bg-surface/90 px-5 pb-5 pt-6 text-center shadow-card outline-none transition-colors focus-visible:ring-2 focus-visible:ring-cyan-ink ${
        cert.is_pinned ? 'border-accent-ink/50' : 'border-line/80 hover:border-accent-ink/40'
      }`}
    >
      {cert.is_pinned && (
        <span className="absolute right-3 top-3 text-xs text-accent-ink" title="Pinned" aria-label="Pinned">
          <i className="fa-solid fa-thumbtack" />
        </span>
      )}

      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-page p-2 shadow-inner ring-1 ring-line transition-transform duration-300 group-hover:scale-110">
        {cert.image_url ? (
          <img src={cert.image_url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
        ) : (
          <i className="fa-solid fa-award text-xl text-accent-ink" />
        )}
      </div>

      <h3 className="mt-4 font-display text-base font-bold leading-snug text-ink">{cert.title}</h3>
      <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-ink3">{cert.issuer}</p>

      <div className="mt-auto pt-5">
        {cert.credential_url ? (
          <a
            href={cert.credential_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-mono text-[11px] uppercase tracking-[0.25em] text-ink3 transition-colors hover:text-accent-ink"
          >
            ❬ Verify ❭
          </a>
        ) : (
          <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-ink3">❬ View ❭</span>
        )}
      </div>
    </motion.div>
  )
}

function Group({ title, icon, certs, onOpen }) {
  return (
    <section className="mb-12" aria-label={title}>
      <h2 className="mb-5 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.3em] text-ink3">
        {icon && <i className={`${icon} text-accent-ink`} />}
        {title}
        <span className="text-ink3/60">({certs.length})</span>
      </h2>
      <div className={GRID}>
        {certs.map((cert, i) => (
          <CertCard key={cert.id} cert={cert} index={i} onOpen={onOpen} />
        ))}
      </div>
    </section>
  )
}

export default function Certifications() {
  usePageMeta('Certifications', 'Professional certifications and courses in data analysis, AI, engineering and more.')
  const { data: certs, loading } = useCollection('certificates')
  const { data: sections } = useCollection('cert_sections')
  const [section, setSection] = useState('all')
  const [selected, setSelected] = useState(null)

  const sectionOf = (c) => c.section_id ?? UNSORTED
  const sectionName = (id) => sections.find((s) => s.id === id)?.name

  // Only sections that have certificates get a chip; certificates without one go under "Other".
  const options = useMemo(() => {
    const count = (id) => certs.filter((c) => sectionOf(c) === id).length
    const list = sections.map((s) => ({ key: s.id, label: s.name, count: count(s.id) })).filter((o) => o.count > 0)
    const other = count(UNSORTED)
    if (list.length && other) list.push({ key: UNSORTED, label: 'Other', count: other })
    return list.length ? [{ key: 'all', label: 'All', count: certs.length }, ...list] : []
  }, [certs, sections])

  // "All": pinned certificates first in their own group, then one group per section.
  // One section chosen: just that section, pinned ones first.
  const groups = useMemo(() => {
    const pinnedFirst = (list) => [...list].sort((a, b) => Number(!!b.is_pinned) - Number(!!a.is_pinned))
    if (section !== 'all') {
      const name = section === UNSORTED ? 'Other' : sectionName(section)
      return [{ key: section, title: name, certs: pinnedFirst(certs.filter((c) => sectionOf(c) === section)) }]
    }
    const pinned = certs.filter((c) => c.is_pinned)
    const rest = certs.filter((c) => !c.is_pinned)
    const bySection = sections
      .map((s) => ({ key: s.id, title: s.name, certs: rest.filter((c) => c.section_id === s.id) }))
      .filter((g) => g.certs.length)
    const unsorted = rest.filter((c) => !c.section_id || !sections.some((s) => s.id === c.section_id))
    return [
      ...(pinned.length ? [{ key: PINNED, title: 'Pinned', icon: 'fa-solid fa-thumbtack', certs: pinned }] : []),
      ...bySection,
      ...(unsorted.length ? [{ key: UNSORTED, title: bySection.length || pinned.length ? 'Other' : 'All certificates', certs: unsorted }] : []),
    ]
  }, [certs, sections, section])

  return (
    <div className="page">
      <SectionHeading command="ls ./certificates" title="Certifications" subtitle="Professional skills and achievements." manageTab="certificates" />

      {options.length > 0 && (
        <div className="mb-10">
          <FilterChips options={options} value={section} onChange={setSection} layoutId="cert-filter" label="Filter certificates by section" />
        </div>
      )}

      {loading ? (
        <SkeletonGrid count={4} className={GRID} itemClass="h-56" />
      ) : certs.length === 0 ? (
        <EmptyState icon="fa-solid fa-award" title="Certifications coming soon" />
      ) : (
        <motion.div key={section} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          {groups.map((g) => (
            <Group key={g.key} title={g.title} icon={g.icon} certs={g.certs} onOpen={setSelected} />
          ))}
        </motion.div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Certificate" size="lg">
        {selected && (
          <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
            {selected.image_url && (
              <div className="media-panel w-full rounded-xl p-6 md:w-1/2">
                <img src={selected.image_url} alt={selected.title} className="media-img mx-auto max-h-[60vh] w-auto max-w-full object-contain" />
              </div>
            )}
            <div className="w-full md:w-1/2">
              <span className="font-mono text-xs text-cyan-ink">
                {selected.issuer}
                {selected.issue_date && ` • ${formatDate(selected.issue_date, { year: 'numeric' })}`}
                {selected.section_id && sectionName(selected.section_id) && ` • ${sectionName(selected.section_id)}`}
              </span>
              <h3 className="mb-3 mt-2 text-2xl font-bold text-ink">{selected.title}</h3>
              {selected.description && <p className="mb-5 text-sm leading-relaxed text-ink2">{selected.description}</p>}
              {selected.credential_url && (
                <a href={selected.credential_url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  <i className="fa-solid fa-certificate" /> Verify Credential
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
