# Referensi dan keputusan desain

Konten profil, riwayat, media dan font berasal dari berkas Syam. Satu akun GitHub yang dipakai adalah dzakysyam

| Referensi | Penerapan |
| --- | --- |
| [Shadcn Studio Hero 44](https://21st.dev/@clevision/components/shadcn-studio-hero-section-44) dan contoh berkas pengguna | Penempatan kartu di samping nama, tali dan fisika |
| [React Bits Lanyard](https://reactbits.dev/components/lanyard) | Aksi tarik, lepas dan balik pada kartu |
| [Aakash Mehra](https://21st.dev/@aakashmehra/components/scroll-stacking-cards) dan contoh berkas pengguna | Kartu proyek bertumpuk, perspektif dan pegas saat gulir |
| [Magic UI](https://magicui.design/docs/components/marquee) | Dua baris keahlian dengan arah berlawanan dan tombol jeda |
| [Codrops](https://tympanus.net/codrops/2026/03/09/building-a-scroll-reactive-3d-gallery-with-three-js-velocity-and-mood-based-backgrounds/) | Gerak foto mengikuti gulir, deformasi ringan dan warna per kategori |
| [GSAP](https://gsap.com/) dan [Motion](https://motion.dev/) | Acuan rasa gerak, diterapkan ulang dengan CSS dan requestAnimationFrame |
| Humanis Insight dan eRapor | Identitas kartu dan materi proyek P3L |

Three.js dipakai langsung untuk kartu lanyard. Tali memakai simulasi Verlet buatan sendiri, galeri memakai CSS 3D. Loop gambar berhenti saat diam atau di luar layar

Material kartu dibuat di aplikasi. Font lokal Instrument Sans, Instrument Serif dan Geist Mono dilengkapi lisensi OFL di frontend/public/fonts. Font situs eRapor aktif belum dapat dicocokkan langsung

StickerPeel dan HoloCard dari React Bits (reactbits.dev). Pola dock mengikuti Magic UI, ditulis ulang tanpa motion. Ikon teknologi dari Simple Icons (CC0) dan Font Awesome Free (CC BY 4.0). Scroll halus memakai GSAP ScrollToPlugin

- Pola pembuka bergaya buku catatan terinspirasi komponen Henry dari 21st.dev, dibuat ulang dengan GSAP dan CSS tanpa paket motion
