# Basis data

Rust membuat `portfolio.db` saat dijalankan pertama kali. SQLx menerapkan migrasi berurutan dari folder migrations. Seed awal dimuat otomatis hanya jika profil belum ada

| Lokasi | Fungsi |
| --- | --- |
| migrations/0001_init.sql | Skema SQLite |
| migrations/0002_visibility.sql | Status publikasi untuk konten |
| seed/seed.sql | Data awal Indonesia dan Inggris |
| tools/generate_seed.py | Sumber data awal dan pemeriksaan gaya teks |
| tools/media-meta.json | Dimensi dan jalur foto |
| uploads/ | WebP hasil unggahan Studio, dibuat saat server berjalan |

Gunakan Studio untuk perubahan harian. Untuk mengubah data awal paket, sunting generator dan jalankan `python3 database/tools/generate_seed.py` dari akar proyek

**Mengatur ulang konten mengganti seluruh perubahan Studio pada tabel portofolio**. Hentikan proses, cadangkan folder database termasuk berkas SQLite dan uploads, lalu jalankan `cargo run --locked -- seed` dari backend jika memang ingin kembali ke isi seed. Pesan di contact_message dipertahankan

Perubahan di Studio tersimpan di database lokal. Seed, berkas foto bawaan dan PDF CV tidak berubah otomatis
