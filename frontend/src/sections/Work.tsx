import { cut } from '../lib/ui'
import { useState } from 'react'
import { ArrowUpRight, Plus } from '../lib/icons'
import { Title } from './Story'
import { Modal, count, useMedia } from '../lib/ui'
import type { Portfolio, Project, Translate } from '../api/types'
import Deck from '../components/ProjectDeck'
const isRepo = (url?: string | null) =>
  Boolean(url?.startsWith('https://github.com/dzakysyam/'))
export default function Work({ data, t }: { data: Portfolio; t: Translate }) {
  const [active, open] = useState<Project | null>(null)
  const featured = data.projects.filter((p) => p.featured && p.image)
  const quiet = useMedia('(prefers-reduced-motion: reduce)')
  const [stacked, stack] = useState(false)
  return (
    <>
      <section id="work" className="wrap section">
        <Title
          number="04"
          label={t('Proyek', 'Work')}
          title={t('Proyek', 'Selected')}
          accent={t('pilihan', 'work')}
        />
        {!quiet && featured.length > 1 && (
          <div className="view">
            {[false, true].map((v) => (
              <button key={String(v)} aria-pressed={stacked === v} onClick={() => stack(v)}>
                {v ? t('Tumpuk', 'Stack') : t('Kisi', 'Grid')}
              </button>
            ))}
          </div>
        )}
        {stacked && !quiet ? (
          <Deck projects={featured} open={open} />
        ) : (
          <div className="cards">
            {featured.map((p) => (
              <button key={p.slug} onClick={() => open(p)}>
                <span className="cover">
                  <img loading="lazy" alt={p.imageAlt || p.title} src={p.image!} data-cut={cut(p.image)} />
                  <i style={{ background: 'var(--red)' }}>
                    <ArrowUpRight />
                  </i>
                </span>
                <b>{p.title}</b>
                <small>{p.subtitle}</small>
                <span className="chips">{p.stack.slice(0, 3).join(' · ')}</span>
              </button>
            ))}
          </div>
        )}
        {data.projects
          .filter((p) => p.evidence)
          .map((p) => (
            <figure className="evidence reveal" key={p.slug}>
              <figcaption>
                <b>{p.title}</b>
                {t(' · Perbandingan akurasi model AI/ML', ' · AI/ML model accuracy')}
              </figcaption>
              <a href={p.evidence!} target="_blank" rel="noreferrer">
                <img
                  loading="lazy"
                  width="721"
                  height="449"
                  src={p.evidence!}
                  alt={p.evidence_note || p.title}
                />
              </a>
              <figcaption>{p.evidence_note}</figcaption>
            </figure>
          ))}
        <div className="eyebrow index">
          {t('Indeks proyek', 'Project index')}
        </div>
        {data.projects.map((p, i) => (
          <button key={p.slug} className="row" onClick={() => open(p)}>
            <small>{count(i + 1)}</small>
            <span>
              {p.title}
              <span className="small">{p.subtitle}</span>
            </span>
            <small>{p.year}</small>
            <ArrowUpRight />
          </button>
        ))}
      </section>
      {active && (
        <Modal title={active.title} close={() => open(null)}>
          <div className="case">
            <small>
              {active.year} / {active.role}
            </small>
            <h2>{active.title}</h2>
            {active.image && (
              <img src={active.image} alt={active.imageAlt || active.title} data-cut={cut(active.image)} />
            )}
            <p>{active.summary}</p>
            <ul>
              {active.points.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            {active.evidence && (
              <figure className="evidence">
                <img src={active.evidence} alt={active.evidence_note || ''} />
                <figcaption>{active.evidence_note}</figcaption>
              </figure>
            )}
            <small>{active.stack.join(' / ')}</small>
            {isRepo(active.repo) && (
              <a
                className="pill outline repo"
                href={active.repo!}
                target="_blank"
                rel="noreferrer"
              >
                {t('Buka repositori', 'Open repository')} <ArrowUpRight />
              </a>
            )}
          </div>
        </Modal>
      )}
      <section id="awards" className="wrap section">
        <Title
          number="05"
          label={t('Prestasi', 'Recognition')}
          title={t('Pencapaian', 'Awards')}
          accent={t('terpilih', '& honors')}
        />
        {data.achievements.map((a, i) => (
          <details className="line" key={i}>
            <summary>
              <small>{a.highlight ? '✳︎' : count(i + 1)}</small>
              <span>
                {a.title}
                <span className="small">{a.issuer}</span>
              </span>
              <small>{a.year}</small>
              <Plus />
            </summary>
            <div className="detail">{a.detail}</div>
          </details>
        ))}
      </section>
    </>
  )
}
