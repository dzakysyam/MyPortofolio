import { useState, useEffect, type FormEvent } from 'react'
import { ArrowUpRight, ArrowUp, Copy, Check } from '../lib/icons'
import type { Profile, Lang, Translate } from '../api/types'
import { Modal } from '../lib/ui'
import { Alert, CircleCheckIcon } from '../components/Alert'
import DartSendButton from '../components/DartSendButton'
export default function Contact({
  profile: p,
  lang,
  t,
}: {
  profile: Profile
  lang: Lang
  t: Translate
}) {
  const [isOpen, open] = useState(false),
    [copy, copied] = useState(false),
    [state, set] = useState(''),
    [dartDone, setDartDone] = useState(false),
    [clock, now] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => now(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    const openMailto = () => {
      if (String(data.website || '').trim()) {
        set('sent')
        return
      }
      const name = String(data.name || '').trim()
      const email = String(data.email || '').trim()
      const company = String(data.company || '').trim()
      const message = String(data.message || '').trim()
      const subject = encodeURIComponent(
        `[Portfolio] ${name}${company ? ` (${company})` : ''}`,
      )
      const body = encodeURIComponent(
        `${message}\n\n---\n${name}\n${email}${company ? `\n${company}` : ''}`,
      )
      window.location.href = `mailto:${p.email}?subject=${subject}&body=${body}`
      set('sent')
    }
    if (
      (import.meta as unknown as { env?: { VITE_STATIC?: string } }).env
        ?.VITE_STATIC === 'true'
    ) {
      openMailto()
      return
    }
    set('sending')
    try {
      const r = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, lang }),
        signal: AbortSignal.timeout(12000),
      })
      if (r.status === 404 || r.status === 405) {
        openMailto()
        return
      }
      set(r.ok ? 'sent' : r.status === 429 ? 'slow' : 'fail')
    } catch {
      openMailto()
    }
  }
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="eyebrow">09 / {t('Kontak', 'Contact')}</div>
        <button
          className="say"
          onClick={() => {
            open(true)
            set('')
            setDartDone(false)
          }}
        >
          {t('Hubungi', 'Get in')} <em>{t('saya', 'touch')}</em> <ArrowUpRight />
        </button>
        <div className="email">
          <a href={'mailto:' + p.email}>{p.email}</a>
          <button
            aria-label={t('Salin email', 'Copy email')}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(p.email)
                copied(true)
                setTimeout(() => copied(false), 2000)
              } catch {
                location.href = 'mailto:' + p.email
              }
            }}
          >
            {copy ? <Check /> : <Copy />}
          </button>
        </div>
        <div className="social">
          {p.links
            .filter((l) => l.kind !== 'email')
            .map((l) => (
              <a href={l.url} key={l.label} target="_blank" rel="noreferrer">
                {l.label}
                <ArrowUpRight />
              </a>
            ))}
        </div>
        <div className="bottom">
          <span>
            © {new Date().getFullYear()} {p.shortName}
          </span>
          <span>
            Jakarta /{' '}
            {new Date(clock).toLocaleTimeString('en-GB', {
              timeZone: 'Asia/Jakarta',
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            WIB
          </span>
          <a href="#home" aria-label={t('Ke atas', 'Back to top')}>
            <ArrowUp />
          </a>
        </div>
        {isOpen && (
          <Modal title={t('Kontak', 'Contact')} close={() => open(false)}>
            {state === 'sent' ? (
              <div className="contact-sent">
                {dartDone ? (
                  <Alert
                    variant="success"
                    size="lg"
                    layout="row"
                    icon={<CircleCheckIcon size={18} />}
                  >
                    <p className="ui-alert-text">
                      {t('Pesan terkirim!', 'Message sent successfully!')}
                    </p>
                  </Alert>
                ) : (
                  <div className="contact-sent-dart">
                    <DartSendButton
                      autoPlayOnMount
                      theme={
                        typeof document !== 'undefined' &&
                        document.documentElement.dataset.theme === 'dark'
                          ? 'dark'
                          : 'light'
                      }
                      label={t('Kirim', 'Send')}
                      ariaLabel={t('Kirim pesan', 'Send message')}
                      sentLabel={t('Terkirim', 'Sent')}
                      holdMs={700}
                      onComplete={() => setDartDone(true)}
                    />
                  </div>
                )}
              </div>
            ) : (
              <form className="contact" onSubmit={submit}>
                <h3>{t('Kirim pesan', 'Get in touch')}</h3>
                <label>
                  {t('Nama', 'Name')}
                  <input name="name" minLength={2} maxLength={80} required />
                </label>
                <label>
                  Email
                  <input name="email" type="email" maxLength={120} required />
                </label>
                <label>
                  {t('Perusahaan (opsional)', 'Company (optional)')}
                  <input name="company" maxLength={120} />
                </label>
                <input name="website" tabIndex={-1} autoComplete="off" hidden />
                <label>
                  {t('Pesan', 'Message')}
                  <textarea
                    name="message"
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={4}
                  />
                </label>
                <p role="status">
                  {state === 'fail'
                    ? t(
                        'Cek isian dan coba lagi',
                        'Check the fields and try again',
                      )
                    : state === 'slow'
                      ? t('Coba lagi dalam 10 menit', 'Try again in 10 minutes')
                      : ''}
                </p>
                <button disabled={state === 'sending'} className="pill">
                  {state === 'sending'
                    ? t('Mengirim', 'Sending')
                    : t('Kirim', 'Send')}{' '}
                  <ArrowUpRight />
                </button>
              </form>
            )}
          </Modal>
        )}
      </div>
    </footer>
  )
}
