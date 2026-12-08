import { CONTACT } from '../lib/constants'
import { usePageMeta } from '../hooks/usePageMeta'
import SectionHeading from '../components/ui/SectionHeading'

const UPDATED = 'December 2026'

export default function Privacy() {
  usePageMeta('Privacy', 'What this site collects about visitors, why, and for how long.')

  return (
    <div className="page max-w-3xl">
      <SectionHeading command="cat privacy.md" title="Privacy" subtitle={`Last updated ${UPDATED}.`} />
      <div className="article">
        <p>
          This is Ian Earl Besañez&apos;s personal portfolio. It collects only what it needs to understand how many people visit
          and to run the blog comments, in line with the Philippine Data Privacy Act of 2012 (RA 10173).
        </p>

        <h2>Visit statistics</h2>
        <p>When you open the site, it records one visit per day with:</p>
        <ul>
          <li>the page you opened and the site that sent you here (if any);</li>
          <li>your approximate location (city, region and country), worked out by the hosting provider from your IP address;</li>
          <li>a <strong>partial</strong> IP address with the last part removed (for example <code>121.58.250.x</code>), never the full address;</li>
          <li>your browser and device type;</li>
          <li>a random ID stored in your browser, so repeat visits on the same day count once.</li>
        </ul>
        <p>
          The city, region, partial IP and browser details are erased after <strong>90 days</strong>; only the country stays,
          for long-term totals. Nothing is used for advertising, sold, or shared with anyone.
        </p>

        <h2>Comments</h2>
        <p>
          If you comment on a blog post, your name and comment are shown publicly. Your email address is used once to send a
          verification code and is shown only partly (for example <code>ma***@gmail.com</code>); the full address is visible
          only to the site owner. Emails are sent through Brevo.
        </p>

        <h2>Your choices</h2>
        <p>
          You can clear your browser&apos;s site data at any time. To see, correct or delete what the site holds about you, or
          to have a comment removed, email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
        </p>
      </div>
    </div>
  )
}
