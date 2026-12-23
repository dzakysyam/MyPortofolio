import { useState } from 'react'
import { Brand } from '../lib/brand'
import { ArrowRight } from '../lib/icons'
import { count } from '../lib/ui'
import { Title } from './Story'
import type { Portfolio, Translate } from '../api/types'

export default function TechStack({ data, t }: { data: Portfolio; t: Translate }) {
  const [code, pick] = useState(data.skills[0]?.code)
  const group = data.skills.find((s) => s.code === code) || data.skills[0]
  if (!group) return null
  return (
    <section id="tech" className="wrap section">
      <Title number="02" label={t('Keahlian', 'Skills')} title="Tech" accent="stack" />
      <div className="tech">
        <div className="tech-tabs">
          {data.skills.map((s, i) => (
            <button key={s.code} aria-pressed={s.code === group.code} onClick={() => pick(s.code)}>
              <small>{count(i + 1)}</small>
              <span>{s.name}</span>
              <ArrowRight />
            </button>
          ))}
        </div>
        <ul className="tech-grid" key={group.code}>
          {group.items.map((v, i) => (
            <li key={v} style={{ animationDelay: `${i * 35}ms` }}>
              <Brand name={v} />
              <span>{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
