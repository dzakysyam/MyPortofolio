# Kontrak API v1

Base URL lokal `http://localhost:8080`
Semua respons JSON, UTF-8

## GET /api/v1/health

```json
{ "status": "ok", "db": "ok", "version": "1.0.0" }
```

## GET /api/v1/portfolio?lang=id|en

Default `lang=id`. Nilai lain ditolak 400
Header `ETag` wajib, balas `304` bila `If-None-Match` cocok. `Cache-Control: public, max-age=60`

```json
{
  "lang": "id",
  "profile": {
    "fullName": "Muhammad Dzaky Syamhaidar",
    "shortName": "Syam",
    "roles": ["Software Engineer", "AI Engineer", "Data Analyst"],
    "headline": "...",
    "summary": "...",
    "location": "Jakarta, Indonesia",
    "email": "...",
    "phone": "...",
    "photo": "/media/brand/potret-merah.webp",
    "photoAlt": "...",
    "cvUrl": null,
    "links": [{ "label": "LinkedIn", "url": "https://...", "kind": "linkedin" }],
    "stats": [{ "value": "3,80", "label": "IPK dari 4,00" }]
  },
  "focus": [{ "code": "data", "title": "...", "body": "..." }],
  "experiences": [{
    "slug": "kemenkeu", "org": "...", "role": "...", "kind": "internship",
    "start": "2026-06", "end": "2026-08", "summary": "...",
    "points": ["..."], "tags": ["..."], "logo": null
  }],
  "projects": [{
    "slug": "petrug", "title": "PETRUG", "subtitle": "...", "year": "2026", "role": "...",
    "summary": "...", "points": ["..."], "stack": ["..."],
    "image": "/media/projects/petrug-hackathon.webp", "imageAlt": "...",
    "accent": "#0f6b5c", "featured": true
  }],
  "achievements": [{ "title": "...", "issuer": "...", "year": "2025", "detail": "...", "highlight": true }],
  "skills": [{ "code": "lang", "name": "...", "items": ["Python"] }],
  "organizations": [{ "org": "...", "role": "...", "year": "2024", "summary": "..." }],
  "gallery": [{
    "slug": "pimnas38-gerbang", "src": "/media/gallery/pimnas38-gerbang.webp",
    "thumb": "/media/gallery/pimnas38-gerbang-t.webp", "width": 1203, "height": 1600,
    "category": "competition", "year": "2025", "caption": "..."
  }]
}
```

Kolom `_id` / `_en` di database dipilih sesuai `lang`, kolom `*_json` di-parse jadi array
Urutan setiap daftar mengikuti `sort_order` naik

## POST /api/v1/contact

Contoh permintaan

```json
{ "name": "Rina", "email": "rina@contoh.id", "company": "", "message": "Halo Syam ...", "lang": "id", "website": "" }
```

Validasi

- `name` 2 sampai 80 karakter setelah trim
- `email` 5 sampai 120 karakter, satu `@`, ada titik di domain
- `message` 10 sampai 2000 karakter
- `company` opsional, maksimal 120
- `website` adalah honeypot, bila terisi balas 201 tapi jangan simpan
- Rate limit 5 pesan per 10 menit per IP, lebihi balas 429
- IP disimpan sebagai hash SHA-256 dengan salt dari env `IP_HASH_SALT`, bukan IP mentah

Respons `201 { "ok": true }`, galat `{ "error": { "code": "validation", "fields": { "email": "invalid" } } }`

## Static

- `/` dan rute lain yang bukan `/api` melayani `frontend/dist`, fallback `index.html`
- `/media/*` dan `/fonts/*` dengan `Cache-Control: public, max-age=31536000, immutable`
- Header keamanan: `Content-Security-Policy` (self, data:, blob:), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`

## Studio

Semua rute di bawah memakai prefiks `/api/v1/admin` dan header `Authorization: Bearer <token>`. Respons privat memakai no-store. Tanpa konfigurasi token, server merespons 503. Token yang tidak cocok menghasilkan 401 dan percobaan berlebihan menghasilkan 429

| Metode | Rute | Hasil |
| --- | --- | --- |
| GET | /items/{table} | columns dan items dalam format tabel, termasuk draf |
| POST | /items/{table} | Buat atau ganti satu baris lengkap. Sertakan id untuk pembaruan. Sukses 204 |
| DELETE | /items/{table}/{id} | Hapus satu baris selain profil. Sukses 204 |
| GET | /inbox | Maksimal 200 pesan terbaru |
| POST | /upload | Multipart file JPG, PNG atau WebP. Respons memuat src, thumb, width dan height |

Daftar tabel ada di backend/src/domain.rs. Gunakan nilai 0 atau 1 untuk published, featured dan highlight. Kolom berakhiran _json berisi string JSON yang merepresentasikan daftar string
