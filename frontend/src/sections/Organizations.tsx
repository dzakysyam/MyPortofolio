import { Title } from './Story'
import { Plus } from '../lib/icons'
import { count } from '../lib/ui'
import type { Portfolio, Translate } from '../api/types'
export default function Organizations({
  data,
  t,
}: {
  data: Portfolio
  t: Translate
}) {
  return (
    <section className="wrap section" id="organizations">
      <Title
        number="07"
        label={t('Kegiatan', 'Activities')}
        title={t('Organisasi', 'Teams')}
        accent={t('& kepanitiaan', '& events')}
      />
      {data.organizations.map((a, i) => (
        <details className="line" key={i}>
          <summary>
            <small>{count(i + 1)}</small>
            <span>
              {a.org}
              <span className="small">{a.role}</span>
            </span>
            <small>{a.year}</small>
            <Plus />
          </summary>
          <div className="detail">{a.summary}</div>
        </details>
      ))}
    </section>
  )
}
