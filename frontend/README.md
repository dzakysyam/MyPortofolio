# Frontend

React 19, TypeScript, Vite dan three.js. Animasi lain memakai CSS

- `src/api/` berisi tipe data dan pengambilan konten dari Rust
- `src/sections/` menyusun tampilan pengunjung
- `src/components/` memuat navigasi dan susunan kartu proyek
- `src/three/` berisi kartu lanyard, meja kerja dan teksturnya
- `src/data/` berisi daftar sertifikat
- `src/lib/` berisi fungsi tampilan, deteksi perangkat, modal dan animasi pembuka
- `src/admin/` adalah Studio khusus pemilik
- `src/styles/` berisi token, tipografi dan aturan responsif
- `public/` menyimpan font berlisensi, foto dan CV

Untuk pengembangan, jalankan backend pada port 8080. Dari folder ini jalankan `npm ci` lalu `npm run dev`. Buka alamat yang diberikan Vite. Permintaan API dan unggahan diteruskan ke Rust

Untuk build jalankan `npm run build`. Rust melayani folder dist. Hindari membuka index.html langsung dari sistem berkas

Animasi besar dinonaktifkan jika perangkat memilih pengurangan gerakan. Pada browser tanpa WebGL, kartu statis tetap bisa dibalik dan galeri memakai kisi
