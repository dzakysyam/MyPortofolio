# Catatan pemeriksaan revisi

## Sudah diperiksa

| Pemeriksaan | Hasil |
| --- | --- |
| Seed dan migrasi 0001 sampai 0004 di SQLite | Lolos, aman dijalankan ulang (9 proyek) |
| Bundel frontend dengan esbuild | Lolos |
| Chromium 1440 px, 820 px, dan 390 px | Tanpa galat konsol, tanpa gambar rusak, tanpa geser horizontal |
| Kartu lanyard | Bisa ditarik dan dibalik |
| Sertifikat, stack navigation, bottom nav, tab Tech Stack, mode gelap | Berfungsi |
| Intro pembuka (sapaan Hai, Selamat Datang! diketik lalu beranda muncul) | Berjalan sekali per sesi, dilewati jika reduced motion atau halaman dibuka di tengah |
| Label pengalaman di pembuka | Kartu muncul saat disorot di desktop dan saat diketuk di HP |
| Palet warna | Kertas, tinta, abu, merah aksen, stabilo kuning di nama, dan titik hijau status aktif. Warna per proyek dan per kategori galeri dinonaktifkan |

## Belum diperiksa

- `npm ci` dan `npm run build` dengan Vite, karena unduhan paket tidak tersedia saat revisi. `package-lock.json` dipangkas manual dari lockfile sebelumnya, gsap ditambahkan kembali. Jika `npm ci` menolak, jalankan `npm install`
- `cargo test` dan `cargo run`, karena crate tidak bisa diunduh. Kode Rust tidak diubah, hanya ditambah `build.rs` dan dua migrasi
- `npm run typecheck`
- Pengujian memakai server pengganti yang meniru API dari seed yang sama
- Perangkat fisik, Lighthouse, Docker

## Perlu dikonfirmasi pemilik

- Butir pengalaman Mitsubishi
- Sertifikat Fuji ditampilkan dengan tanggal lahir, jenis kelamin, nomor registrasi, dan QR ditutup
- Tahun foto lepkom-tim-asisten dan lepkom-suasana-lab (2024) serta lepkom-foto-kelas (2026)
- Caption foto p3l-tim-sekolah, diskusi-perpustakaan, tim-kemenkeu, kegiatan-lapangan, mc-acara, tim-sertifikat, tim-usai-kompetisi
