import { useState, type FormEvent } from 'react'
import './admin.css'
const labels: Record<string, string> = {
  profile: 'Profil',
  profile_link: 'Tautan',
  profile_stat: 'Statistik',
  focus_area: 'Fokus',
  experience: 'Pengalaman',
  project: 'Proyek',
  achievement: 'Prestasi',
  skill_group: 'Keahlian',
  organization: 'Organisasi',
  gallery_item: 'Galeri',
  inbox: 'Pesan',
}
const choices: Record<string, string[]> = {
  profile_link: ['email', 'phone', 'linkedin', 'github', 'other'],
  experience: ['internship', 'work', 'program', 'teaching'],
  gallery_item: [
    'competition',
    'internship',
    'program',
    'project',
    'teaching',
    'volunteer',
  ],
}
type Row = Record<string, string | number | null>
interface Listing {
  columns: string[]
  items: Row[]
}
const optional = [
  'logo',
  'cv_url',
  'end_date',
  'image',
  'image_alt',
  'repo',
  'evidence',
  'evidence_note_id',
  'evidence_note_en',
]
const number = ['sort_order', 'width', 'height']
const flags = ['published', 'highlight', 'featured']
function label(row: Row) {
  return (
    row.title ||
    row.title_id ||
    row.org ||
    row.name_id ||
    row.full_name ||
    row.label ||
    row.label_id ||
    row.caption_id ||
    row.slug
  )
}
export default function Admin() {
  const [key, unlock] = useState(''),
    [tab, select] = useState('profile'),
    [msg, tell] = useState(''),
    [busy, wait] = useState(false)
  const [data, list] = useState<Listing>({ columns: [], items: [] })
  const [edit, form] = useState<Row | null>(null)
  async function api(path: string, options: RequestInit = {}, token = key) {
    const r = await fetch('/api/v1/admin/' + path, {
      ...options,
      cache: 'no-store',
      headers: { ...options.headers, Authorization: 'Bearer ' + token },
    })
    if (!r.ok)
      throw new Error(
        (
          {
            401: 'Token tidak sesuai',
            503: 'Atur ADMIN_TOKEN pada server terlebih dahulu',
            400: 'Periksa format dan isi semua kolom',
            409: 'Nilai ganda atau tidak valid',
            429: 'Tunggu sebelum mencoba lagi',
          } as Record<number, string>
        )[r.status] || 'Permintaan gagal',
      )
    return r.status === 204 ? null : r.json()
  }
  async function run(fn: () => Promise<void>) {
    wait(true)
    tell('')
    try {
      await fn()
    } catch (err) {
      tell((err as Error).message)
    } finally {
      wait(false)
    }
  }
  async function load(t: string, token = key) {
    const value =
      t === 'inbox'
        ? { columns: [], items: await api('inbox', {}, token) }
        : await api('items/' + t, {}, token)
    select(t)
    list(value)
    unlock(token)
    form(null)
  }
  function save(e: FormEvent) {
    e.preventDefault()
    if (!edit) return
    run(async () => {
      const row = { ...edit }
      for (const k of data.columns) {
        if (k === 'id') continue
        if (optional.includes(k) && !row[k]) row[k] = null
        if (k.endsWith('_json')) {
          const val = String(row[k] || '')
          row[k] = JSON.stringify(
            val
              .split('\n')
              .map((v) => v.trim())
              .filter(Boolean),
          )
        }
      }
      await api('items/' + tab, {
        method: 'POST',
        body: JSON.stringify(row),
        headers: { 'Content-Type': 'application/json' },
      })
      await load(tab)
      tell('Tersimpan')
    })
  }
  function start(r?: Row) {
    const record: Row = {}
    for (const k of data.columns) {
      if (k === 'id' && !r) continue
      record[k] =
        r?.[k] ??
        (k === 'published'
          ? 1
          : k === 'sort_order'
            ? data.items.length
            : flags.includes(k)
              ? 0
              : ['kind', 'category'].includes(k)
                ? choices[tab][0]
                : '')
      if (k.endsWith('_json') && r)
        record[k] = JSON.parse(String(record[k])).join('\n')
    }
    form(record)
  }
  function upload(file?: File) {
    if (!edit || !file) return
    run(async () => {
      const body = new FormData()
      body.append('file', file)
      const result = await api('upload', { method: 'POST', body })
      form({
        ...edit,
        ...(tab === 'gallery_item'
          ? result
          : {
              [tab === 'profile'
                ? 'photo'
                : tab === 'experience'
                  ? 'logo'
                  : 'image']: result.src,
            }),
      })
      tell('Foto siap, simpan perubahan untuk menerbitkan')
    })
  }
  return (
    <main className="studio wrap">
      <div className="bar">
        <a href="/" className="logo">
          <img src="/mark.svg" alt="" />
          Syam / Studio
        </a>
        {key && <button onClick={() => location.reload()}>Keluar</button>}
      </div>
      {!key ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const token = String(new FormData(e.currentTarget).get('token'))
            run(() => load('profile', token))
          }}
        >
          <label>
            Token admin
            <input
              autoComplete="current-password"
              type="password"
              required
              name="token"
            />
          </label>
          <button className="pill" disabled={busy}>
            Masuk
          </button>
        </form>
      ) : (
        <div className="workspace">
          <aside>
            {Object.entries(labels).map(([k, v]) => (
              <button
                key={k}
                className={tab === k ? 'chosen' : ''}
                disabled={busy}
                onClick={() => run(() => load(k))}
              >
                {v}
              </button>
            ))}
          </aside>
          <div>
            <div className="bar">
              <h3>{labels[tab]}</h3>
              {!edit && tab !== 'inbox' && tab !== 'profile' && (
                <button onClick={() => start()}>+ Tambah</button>
              )}
            </div>
            {edit ? (
              <form onSubmit={save}>
                {['project', 'gallery_item', 'profile', 'experience'].includes(
                  tab,
                ) && (
                  <label>
                    Unggah gambar (maks 8 MB)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => upload(e.target.files?.[0])}
                    />
                  </label>
                )}
                {data.columns
                  .filter((k) => k !== 'id')
                  .map((k) => {
                    const value = edit[k] ?? ''
                    const update = (v: string | number) =>
                      form({ ...edit, [k]: v })
                    return (
                      <label key={k}>
                        {k.replace('_json', '').replaceAll('_', ' ')}{' '}
                        {k.endsWith('_json') ? '(satu per baris)' : ''}
                        {flags.includes(k) ? (
                          <input
                            type="checkbox"
                            checked={!!value}
                            onChange={(e) => update(Number(e.target.checked))}
                          />
                        ) : ['kind', 'category'].includes(k) ? (
                          <select
                            value={value}
                            onChange={(e) => update(e.target.value)}
                          >
                            {choices[tab].map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        ) : /summary|detail|body|_json/.test(k) ? (
                          <textarea
                            rows={4}
                            value={value}
                            onChange={(e) => update(e.target.value)}
                          />
                        ) : (
                          <input
                            required={!optional.includes(k)}
                            type={number.includes(k) ? 'number' : 'text'}
                            value={value}
                            onChange={(e) => update(e.target.value)}
                          />
                        )}
                      </label>
                    )
                  })}
                <div className="bar">
                  <button className="pill" disabled={busy}>
                    Simpan
                  </button>
                  <button type="button" onClick={() => form(null)}>
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              data.items.map((r, i) =>
                tab === 'inbox' ? (
                  <article key={i}>
                    <h4>
                      {r.name} / {r.company}
                    </h4>
                    <small>
                      {r.email} · {r.created}
                    </small>
                    <p>{r.message}</p>
                  </article>
                ) : (
                  <div className="bar" key={i}>
                    <span>
                      {r.published === 0 ? '[Draf] ' : ''}
                      {label(r)}
                    </span>
                    <button disabled={busy} onClick={() => start(r)}>
                      Ubah
                    </button>
                    {tab !== 'profile' && (
                      <button
                        disabled={busy}
                        onClick={() => {
                          if (confirm('Hapus entri ini?'))
                            run(async () => {
                              await api('items/' + tab + '/' + r.id, {
                                method: 'DELETE',
                              })
                              await load(tab)
                            })
                        }}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                ),
              )
            )}
            {!edit && !data.items.length && <p>Belum ada data</p>}
          </div>
        </div>
      )}
      {msg && <output>{msg}</output>}
    </main>
  )
}
