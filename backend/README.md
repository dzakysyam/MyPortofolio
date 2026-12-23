# Backend

Jalankan dari folder ini dengan `cargo run --locked` setelah frontend dibangun

- `main.rs` merakit konfigurasi, koneksi, router dan penghentian proses
- `config.rs` membaca variabel lingkungan dan file .env opsional
- `domain.rs` memvalidasi pesan dan menentukan daftar tabel yang dapat diakses
- `repository.rs` menangani migrasi, seed, pembacaan SQLite dan pemetaan data bilingual
- `service.rs` menyimpan cache, ETag dan penghitung pembatasan akses dalam memori
- `http.rs` menangani permintaan publik, header keamanan dan berkas statis
- `admin.rs` menangani autentikasi Studio, perubahan entri, pesan dan unggahan
- `tests.rs` menjalankan tes validasi dan router di SQLite dalam memori

```sh
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
```

Batas pesan menggunakan IP koneksi TCP langsung. Jika berjalan di belakang reverse proxy, atur pembatasan per pengunjung di proxy. Jangan membuka akses langsung ke port backend dari internet

Gunakan satu proses untuk satu berkas SQLite. Cache server diperbarui setiap penulisan dari Studio. Perubahan di luar Studio memerlukan restart
