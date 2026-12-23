import type { ReactNode } from 'react'
import { Plus, Network, ScanLine, Panels } from '../lib/icons'
import type { Portfolio, Translate } from '../api/types'
import { count } from '../lib/ui'
import ProfileCard from '../components/ProfileCard'
export function Title({
  number,
  label,
  title,
  accent,
}: {
  number: string
  label: string
  title: string
  accent: string
}) {
  return (
    <div className="title reveal">
      <div className="eyebrow">
        <span>{number} /</span> {label}
      </div>
      <h2>
        {title} <em>{accent}</em>
      </h2>
    </div>
  )
}
export default function Story({
  data,
  t,
  gl,
  children,
}: {
  data: Portfolio
  t: Translate
  gl: boolean
  children?: ReactNode
}) {
  const p = data.profile
  function date(d: string | null, year: boolean) {
    if (!d) return t('sekarang', 'present')
    if (year) return d.slice(0, 4)
    return new Date(d + '-01T00:00:00').toLocaleString(data.lang, {
      month: 'short',
      year: 'numeric',
    })
  }
  return (
    <>
      <section id="about" className="wrap section">
        <div className="about">
          <div>
            <Title
              number="01"
              label={t('Profil', 'Profile')}
              title={t('Tentang', 'About')}
              accent={t('saya', 'me')}
            />
            <p className="lead">{p.summary}</p>
            <div className="stats">
              {p.stats.map((s) => (
                <div key={s.label}>
                  <strong>{s.value}</strong>
                  <small>{s.label}</small>
                </div>
              ))}
            </div>
          </div>
          <ProfileCard p={p} gl={gl} />
        </div>
        <div className="focus">
          {data.focus.map((item, i) => {
            const Icon = [Network, ScanLine, Panels][i % 3]
            return (
              <article key={item.code} className="reveal">
                <Icon />
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            )
          })}
        </div>
      </section>
      {children}
      <section id="experience" className="wrap section">
        <Title
          number="03"
          label={t('Pengalaman', 'Experience')}
          title={t('Rekam', 'My')}
          accent={t('jejak', 'experience')}
        />
        {data.experiences.map((e, i) => {
          const y = ['lepkom', 'mitsubishi'].includes(e.slug)
          return (
            <details className="line" key={e.slug}>
              <summary>
                <small>{count(i + 1)}</small>
                <span>
                  {e.org}
                  <span className="small">{e.role}</span>
                </span>
                <small>
                  {date(e.start, y)} - {date(e.end, y)}
                </small>
                <Plus />
              </summary>
              <div className="detail">
                <p>{e.summary}</p>
                <ul>
                  {e.points.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
                <small>{e.tags.join(' / ')}</small>
              </div>
            </details>
          )
        })}
      </section>
    </>
  )
}
