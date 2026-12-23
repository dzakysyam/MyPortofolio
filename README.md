# Syam · Portofolio 3D

Portofolio Muhammad Dzaky Syamhaidar dalam bahasa Indonesia dan Inggris

## Mulai di localhost

Pasang Node.js 22.12+ atau 24, npm, Rust 1.93+ beserta Cargo, dan compiler C untuk SQLite. Pada Windows gunakan Visual Studio Build Tools dengan komponen Desktop development with C++. Koneksi internet diperlukan untuk mengunduh dependensi saat pertama kali menjalankan proyek

Buka terminal di folder yang berisi file ini. Jalankan

```sh
node start.mjs
```

Buka [localhost:8080](http://localhost:8080) setelah terminal menampilkan Syam listening. Gunakan Ctrl+C untuk berhenti. Proses pertama memerlukan waktu untuk kompilasi Rust

Perintah tersebut memasang paket frontend jika belum ada, membangun React, dan menjalankan Axum. Database berisi 5 pengalaman, 9 proyek, 7 prestasi, 5 kelompok keahlian, 5 kegiatan dan 35 foto, ditambah 9 sertifikat di frontend

Jika sebelumnya sudah pernah menjalankan versi lama di folder yang sama, migrasi 0004 mengisi ulang konten secara otomatis. Perubahan yang dibuat lewat Studio sebelumnya akan tertimpa, pesan kontak tetap aman

## Menjalankan secara manual

```sh
cd frontend
npm ci
npm run build
cd ../backend
cargo run --locked
```

Untuk pengembangan frontend dengan pembaruan otomatis, jalankan `npm run dev` di terminal kedua dari frontend. Server Rust tetap berjalan di port 8080

## Struktur

| Folder | Isi |
| --- | --- |
| [frontend](frontend/README.md) | Komponen, animasi, aset, CV, tampilan Studio |
| [backend](backend/README.md) | Rust, Axum, layanan data, validasi, HTTP, pengujian |
| [database](database/README.md) | Migrasi SQLite, seed dan generator konten |
| [docs](docs/API.md) | Kontrak API, hasil pengujian dan referensi |

## Cara menjelajah

- Tarik kartu untuk mengayunkannya, ketuk untuk melihat sisi belakang
- Gulir kartu proyek dan buka detail dari kartu atau indeks
- Di galeri gunakan gulir desktop, geser horizontal di ponsel atau pilih kisi foto. Buka foto, gunakan panah kiri atau kanan, lalu Esc untuk menutup
- Gunakan tombol tumpukan di header atau bar bawah untuk berpindah bagian. Suara antarmuka nonaktif saat dibuka
- Pilihan bahasa dan tema tersimpan di browser

## Mengelola konten di Studio

Secara bawaan API admin nonaktif. Untuk mengaktifkannya, salin `backend/.env.example` menjadi `backend/.env`. Buat dua nilai acak berbeda menggunakan pengelola kata sandi dan isi ADMIN_TOKEN serta IP_HASH_SALT. Gunakan sedikitnya 32 karakter acak untuk token, lalu jalankan ulang server

Buka [localhost:8080/admin](http://localhost:8080/admin), masukkan token, pilih kategori dan simpan perubahan. Token hanya disimpan di memori tab. Muat ulang atau pilih Keluar untuk mengunci Studio. Konten publik bisa tertahan di cache browser hingga 60 detik

- Kolom ID dan EN memuat kedua bahasa. Kolom daftar menerima satu item per baris. Tanggal pengalaman memakai format YYYY-MM
- Centang published untuk publikasi, featured untuk proyek pilihan dengan gambar dan highlight untuk prestasi utama
- Gambar JPG, PNG atau WebP hingga 8 MB disimpan sebagai WebP dan thumbnail. Unggahan menghasilkan URL publik, termasuk bila entri masih draf
- Pesan kontak disimpan di SQLite dan dapat dibaca di Studio. Tidak ada layanan pengiriman email eksternal
- Unduh CV memakai `frontend/public/cv/Syam-CV.pdf`, timpa berkas itu kalau CV diperbarui
- Sertifikat baru: simpan gambar di `frontend/public/media/certificates` lalu tambah satu baris di `frontend/src/data/certificates.ts`
- Jangan masukkan token atau database aktif ke Git. Gunakan HTTPS bila situs dipublikasikan

## Docker opsional

```sh
docker compose up --build
```

Gunakan port 8080 saat server native berhenti. Compose membaca ADMIN_TOKEN dan IP_HASH_SALT dari environment atau file .env di akar proyek. Data Docker tersimpan dalam volume portfolio_data tersendiri. Hentikan dengan `docker compose down` tanpa opsi penghapusan volume

## Sebelum publikasi

Periksa kembali informasi publik, foto, CV, nomor WhatsApp, dan tujuh caption yang ditandai di [catatan QA](docs/QA.md). Lihat juga [referensi komponen](docs/REFERENSI.md)
