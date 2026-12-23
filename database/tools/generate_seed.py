"""Sumber konten portofolio -> database/seed/seed.sql
Semua teks: tanpa titik di akhir, tanpa em/en dash, kalimat pendek"""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent

META = json.load(open(HERE / "media-meta.json"))
OUT = HERE.parent / "seed" / "seed.sql"

profile = dict(
    full_name="Muhammad Dzaky Syamhaidar",
    short_name="Syam",
    roles=["Software Engineer", "AI Engineer", "Data Analyst"],
    headline_id="Berlatar belakang Informatika Universitas Gunadarma dengan minat pada rekayasa perangkat lunak, kecerdasan artifisial, dan analisis data",
    headline_en="Informatics background from Universitas Gunadarma with interests in software engineering, artificial intelligence, and data analysis",
    summary_id="Berpengalaman pada pengembangan perangkat lunak, pemodelan pembelajaran mesin, dan analisis data untuk mendukung pengambilan keputusan operasional",
    summary_en="Experienced in software development, machine learning modelling, and data analysis that supports operational decision making",
    location="Jakarta, Indonesia",
    email="mdzakysyam1204@gmail.com",
    phone="+62 856-9159-7400",
    photo="/media/brand/potret-merah.webp",
    photo_alt="Potret formal Muhammad Dzaky Syamhaidar berlatar merah",
)
links = [
    ("Email", "mailto:mdzakysyam1204@gmail.com", "email"),
    ("WhatsApp", "https://wa.me/6285691597400", "phone"),
    ("LinkedIn", "https://www.linkedin.com/in/muhammaddzakysyamhaidar/", "linkedin"),
    ("GitHub", "https://github.com/dzakysyam", "github"),
]
stats = [
    ("3,80", "IPK dari 4,00", "GPA out of 4.00"),
    ("1,2%", "Proposal teratas PIMNAS 38", "Top PIMNAS 38 proposals"),
    ("924", "Jam belajar Pijak x IBM", "Pijak x IBM learning hours"),
    ("94", "Nilai capstone AI Engineer", "AI Engineer capstone score"),
]
focus = [
    ("data", "Analitik data real-time", "Real-time data analytics",
     "Data operasional diolah otomatis menjadi dashboard dan notifikasi agar keputusan diambil lebih cepat",
     "Operational data processed into dashboards and alerts for faster decisions"),
    ("ml", "Machine learning untuk mitigasi risiko", "Machine learning for risk mitigation",
     "Model klasifikasi dan peringatan dini untuk mengenali potensi kebocoran, kerusakan pipa, dan transaksi mencurigakan",
     "Classification and early warning models that flag leaks, pipeline damage, and suspicious transactions"),
    ("web", "Sistem web yang andal", "Reliable web systems",
     "REST API, autentikasi JWT, dan SSO terintegrasi untuk kebutuhan layanan sekolah dan organisasi",
     "REST APIs, JWT authentication, and integrated SSO for school and organisation services"),
]
experiences = [
    dict(slug="kemenkeu", org="Kementerian Keuangan Republik Indonesia",
         role_id="Magang Software Engineer dan Data Automation", role_en="Software Engineer and Data Automation Intern",
         kind="internship", start="2026-06", end="2026-08", logo=None,
         summary_id="Membangun sistem monitoring data real-time untuk tim internal",
         summary_en="Built a real-time data monitoring system for an internal team",
         points_id=["Integrasi Instagram Graph API ke pipeline data otomatis",
                    "Penjadwalan cron job untuk mengambil, mengolah, dan menyimpan data",
                    "Dashboard internal plus notifikasi Telegram untuk insight harian"],
         points_en=["Integrated the Instagram Graph API into an automated data pipeline",
                    "Scheduled cron jobs to collect, process, and store data",
                    "Internal dashboard plus Telegram alerts for daily insights"],
         tags=["Instagram Graph API", "Data Pipeline", "Cron Job", "Telegram Bot", "Dashboard"]),
    dict(slug="pijak-ibm", org="Pijak x IBM SkillsBuild",
         role_id="AI Engineer Learning Path", role_en="AI Engineer Learning Path",
         kind="program", start="2026-02", end="2026-05", logo=None,
         summary_id="Lulus penuh dengan proyek akhir selesai",
         summary_en="Graduated in full with the final project completed",
         points_id=["Machine learning klasifikasi, regresi, dan clustering pada data tabular",
                    "Deep learning untuk teks dan gambar, nilai 92",
                    "Sistem ML end-to-end dengan automatic re-training, nilai capstone 94"],
         points_en=["Classification, regression, and clustering on tabular data",
                    "Deep learning for text and images, scored 92",
                    "End-to-end ML system with automatic re-training, capstone scored 94"],
         tags=["Python", "TensorFlow", "Machine Learning", "Deep Learning", "MLOps"]),
    dict(slug="sxc", org="StudentsxCEOs International Summit",
         role_id="Magang Backend Developer", role_en="Backend Developer Intern",
         kind="internship", start="2025-07", end="2026-02", logo=None,
         summary_id="Staff of Information and Technology untuk SxC International Summit 2025",
         summary_en="Staff of Information and Technology for SxC International Summit 2025",
         points_id=["Pengujian dan debugging API memakai Postman",
                    "Merancang dan mengelola database MySQL",
                    "Autentikasi berbasis JWT untuk akses data yang aman"],
         points_en=["API testing and debugging with Postman",
                    "Designed and managed MySQL databases",
                    "JWT based authentication for secure data access"],
         tags=["REST API", "MySQL", "JWT", "Postman"]),
    dict(slug="lepkom", org="Lepkom Universitas Gunadarma",
         role_id="Asisten Laboratorium Komputer", role_en="Computer Lab Assistant",
         kind="teaching", start="2024-01", end=None, logo=None,
         summary_id="Membimbing praktikum mahasiswa di Laboratorium Lepkom",
         summary_en="Tutoring student practicum sessions at the Lepkom Laboratory",
         points_id=["Query, filtering, dan pengelolaan dataset dengan MySQL dan SSMS",
                    "Akses data berbasis API dengan Go",
                    "Membantu kasus nyata di basis data, jaringan, web, dan AI"],
         points_en=["Querying, filtering, and dataset management with MySQL and SSMS",
                    "API based data access with Go",
                    "Real cases in databases, networking, web, and AI"],
         tags=["MySQL", "SSMS", "Go", "Mentoring"]),
    dict(slug="mitsubishi", org="PT Mitsubishi Motors Krama Yudha Indonesia",
         role_id="Operator Painting", role_en="Painting Operator",
         kind="work", start="2022-01", end="2023-12", logo=None,
         summary_id="Berorientasi pada data produksi, dengan pemahaman Control Center Room, K3 industri, dan kepatuhan terhadap SOP",
         summary_en="Focused on production data, with an understanding of Control Center Room work, industrial safety, and SOP discipline",
         points_id=["Melakukan analisis data pada proses produksi",
                    "Mempelajari cara kerja Control Center Room",
                    "Memahami Keselamatan dan Kesehatan Kerja (K3) industri",
                    "Selalu menaati Standar Operasional Prosedur (SOP) saat mengoperasikan robot dan mesin painting",
                    "Memantau monitor ALC dan barcode untuk pelacakan produksi"],
         points_en=["Analysed data from the production process",
                    "Learned how a Control Center Room operates",
                    "Understood industrial occupational health and safety (K3)",
                    "Followed standard operating procedures when operating painting robots and machines",
                    "Monitored ALC screens and barcodes for production tracking"],
         tags=["Analisis Data", "Control Center Room", "K3 Industri", "SOP"]),
]
projects = [
    dict(slug="petrug", title="PETRUG", featured=1, accent="#0f6b5c",
         subtitle_id="Peringatan dini risiko integritas pipa migas", subtitle_en="Early warning for oil pipeline integrity risk",
         year="2026", role_id="ML engineer", role_en="ML engineer",
         summary_id="Proof of concept untuk SKK Migas IOC Digital Hackathon 2026, lolos ke tahap wawancara",
         summary_en="Proof of concept for the SKK Migas IOC Digital Hackathon 2026, reached the interview stage",
         points_id=["Prediksi status pipa baja AISI 4145H dari dinamika tekanan dan aliran",
                    "Akurasi enam model: Random Forest 0,983, SVM 0,979, Gradient Boosting 0,975, KNN 0,966, Decision Tree 0,950, Logistic Regression 0,913",
                    "Klasifikasi Normal, Warning, dan Critical pada dataset sintetis sekitar 1.140 baris",
                    "Dashboard Streamlit untuk risk score, confidence, tren, dan riwayat alert"],
         points_en=["Predicts AISI 4145H steel pipe status from pressure and flow dynamics",
                    "Accuracy of six models: Random Forest 0.983, SVM 0.979, Gradient Boosting 0.975, KNN 0.966, Decision Tree 0.950, Logistic Regression 0.913",
                    "Normal, Warning, and Critical classes on a synthetic dataset of about 1,140 rows",
                    "Streamlit dashboard for risk score, confidence, trends, and alert history"],
         stack=["Python", "Pandas", "scikit-learn", "Streamlit"],
         image="/media/projects/petrug-hackathon.webp", image_alt="Poster SKK Migas IOC Digital Hackathon AI/ML 2026",
         evidence="/media/projects/petrug-akurasi.webp",
         evidence_note_id="Perbandingan akurasi enam algoritma pada data SCADA sintetis, Random Forest tertinggi 0,983",
         evidence_note_en="Accuracy of six algorithms on synthetic SCADA data, Random Forest highest at 0.983"),
    dict(slug="siagas", title="SiaGas", featured=1, accent="#e0631b",
         subtitle_id="Deteksi kebocoran gas real-time berbasis IoT dan AI", subtitle_en="Real-time gas leak detection with IoT and AI",
         year="2025", role_id="Ketua tim dan AI developer", role_en="Team lead and AI developer",
         summary_id="Finalis nasional PIMNAS 38 dan penerima pendanaan PKM-KC 2025",
         summary_en="National finalist at PIMNAS 38 and PKM-KC 2025 grant recipient",
         points_id=["ESP32-S3 dengan sensor MQ-6, MQ-2, MQ-135, BME680, dan PMS5003",
                    "Data sensor dikirim lewat MQTT lalu diklasifikasi secara real-time",
                    "Memimpin pengembangan model, evaluasi, dan dokumentasi teknis"],
         points_en=["ESP32-S3 with MQ-6, MQ-2, MQ-135, BME680, and PMS5003 sensors",
                    "Sensor data streamed over MQTT and classified in real time",
                    "Led model development, evaluation, and technical documentation"],
         stack=["ESP32-S3", "MQTT", "Python", "TensorFlow"],
         image="/media/projects/siagas-render.webp", image_alt="Render 3D perangkat SiaGas"),
    dict(slug="humanis-insight", title="Humanis Insight", featured=1, accent="#1f3fbf",
         subtitle_id="SSO dan ekosistem aplikasi SMK Tiara Nusa One", subtitle_en="SSO and app ecosystem for SMK Tiara Nusa One",
         year="2026", role_id="Project manager Kelompok 1", role_en="Project manager, Group 1",
         summary_id="Proyek P3L yang menyatukan aplikasi sekolah di bawah satu login",
         summary_en="P3L project that puts the school's apps behind a single login",
         points_id=["Identity provider OIDC dengan PKCE untuk semua aplikasi bidang",
                    "eRapor, Presta dengan presensi QR, Sentra-TU, Tracer Study, E-Point, RIASEC",
                    "Akses per peran untuk guru, BK, wali kelas, dan siswa"],
         points_en=["OIDC identity provider with PKCE for every department app",
                    "eRapor, Presta with QR attendance, Sentra-TU, Tracer Study, E-Point, RIASEC",
                    "Role based access for teachers, counselors, homeroom teachers, and students"],
         stack=["Next.js", "TypeScript", "PostgreSQL", "Prisma", "OIDC"],
         repo="https://github.com/dzakysyam/Humanis-Insight-2026-2027",
         image="/media/projects/eraport-landing.webp", image_alt="Halaman depan eRapor SMK Tiara Nusa One"),
    dict(slug="monitoring-kemenkeu", title="Monitor Instagram Real-time", featured=0, accent="#7a5a12",
         subtitle_id="Pipeline data dan notifikasi untuk tim internal", subtitle_en="Data pipeline and alerts for an internal team",
         year="2026", role_id="Software engineer magang", role_en="Software engineering intern",
         summary_id="Dibangun selama magang di Kementerian Keuangan",
         summary_en="Built during the Ministry of Finance internship",
         points_id=["Instagram Graph API sebagai sumber data",
                    "Cron job untuk pengambilan dan pengolahan berkala",
                    "Insight dikirim ke dashboard dan bot Telegram"],
         points_en=["Instagram Graph API as the data source",
                    "Cron jobs for scheduled collection and processing",
                    "Insights delivered to a dashboard and a Telegram bot"],
         stack=["Python", "Graph API", "Cron", "Telegram"], image=None, image_alt=None),
    dict(slug="fraud-detection", title="Bank Fraud Detection", featured=0, accent="#3b3b3b",
         subtitle_id="Deteksi risiko transaksi dengan unsupervised dan supervised learning", subtitle_en="Transaction risk detection with unsupervised and supervised learning",
         year="2026", role_id="Pengembang tunggal", role_en="Solo developer",
         summary_id="Pipeline Python dari preprocessing sampai model siap pakai",
         summary_en="Python pipeline from preprocessing to a ready model",
         points_id=["Clustering K-Means lalu klasifikasi Decision Tree dan Random Forest",
                    "Validasi PCA dan tuning GridSearchCV",
                    "Artefak model disimpan dengan joblib"],
         points_en=["K-Means clustering followed by Decision Tree and Random Forest classifiers",
                    "PCA validation and GridSearchCV tuning",
                    "Model artifacts saved with joblib"],
         stack=["Python", "scikit-learn", "Pandas", "joblib"],
         repo="https://github.com/dzakysyam/Bank-Fraud-Detection-with-Unsupervised-and-Supervised-Learning", image=None, image_alt=None),
    dict(slug="madi", title="MaDi", featured=0, accent="#3b3b3b",
         subtitle_id="Pengumuman kampus yang ramah aksesibilitas", subtitle_en="Accessible campus announcements",
         year="2026", role_id="Pengembang tunggal", role_en="Solo developer",
         summary_id="Aplikasi desktop yang menyusun pengumuman kampus menjadi kartu informasi yang jelas",
         summary_en="A desktop app that turns campus announcements into clear information cards",
         points_id=["Tambah, lihat, ubah, dan hapus pengumuman", "Tampilan menyesuaikan kebutuhan akses pengguna"],
         points_en=["Create, read, update, and delete announcements", "Interface adapts to the reader's access needs"],
         stack=["Java", "Swing", "Spring", "Hibernate"],
         repo="https://github.com/dzakysyam/MaDi-Mahasiswa_Disabilitas-", image=None, image_alt=None),
    dict(slug="aplikasi-mahasiswa", title="AplikasiMahasiswa", featured=0, accent="#3b3b3b",
         subtitle_id="Pengelolaan data mahasiswa dengan arsitektur berlapis", subtitle_en="Student data management with a layered architecture",
         year="2026", role_id="Pengembang tunggal", role_en="Solo developer",
         summary_id="Aplikasi desktop praktikum untuk mengelola data mahasiswa",
         summary_en="A practicum desktop app for managing student records",
         points_id=["Lapisan model, DAO, service, controller, dan view", "Hibernate, Spring AOP untuk logging, dan MySQL"],
         points_en=["Model, DAO, service, controller, and view layers", "Hibernate, Spring AOP logging, and MySQL"],
         stack=["Java", "Spring", "Hibernate", "MySQL"],
         repo="https://github.com/dzakysyam/AplikasiMahasiswa", image=None, image_alt=None),
    dict(slug="q-learning-saham", title="Q-Learning Saham", featured=0, accent="#3b3b3b",
         subtitle_id="Keputusan beli, jual, dan tahan dari data historis", subtitle_en="Buy, sell, and hold decisions from historical prices",
         year="2026", role_id="Pengembang tunggal", role_en="Solo developer",
         summary_id="Reinforcement learning sederhana untuk data harga saham",
         summary_en="A compact reinforcement learning agent for stock price data",
         points_id=["Agen Q-Learning dengan tiga aksi", "Dilatih pada data harga historis"],
         points_en=["Q-Learning agent with three actions", "Trained on historical price data"],
         stack=["Python", "NumPy", "Reinforcement Learning"], image=None, image_alt=None),
    dict(slug="smartfan", title="Smartfan IoT", featured=0, accent="#3b3b3b",
         subtitle_id="Kipas pintar dengan kontrol dari aplikasi", subtitle_en="Smart fan controlled from a mobile app",
         year="2024", role_id="Anggota tim", role_en="Team member",
         summary_id="Mewakili jurusan Informatika di pameran teknologi BEM FTI UG",
         summary_en="Represented Informatics at the BEM FTI UG tech exhibition",
         points_id=["Server MQTT dan aplikasi mobile", "Monitoring dan kontrol kecepatan dari jarak jauh"],
         points_en=["MQTT server and a mobile app", "Remote monitoring and speed control"],
         stack=["IoT", "MQTT", "Mobile"], image=None, image_alt=None),
]
achievements = [
    ("Finalis Nasional PIMNAS 38", "National Finalist, PIMNAS 38", "Kemdiktisaintek", "2025",
     "Ketua tim dan AI developer SiaGas, masuk 1,2% teratas dari 33.093 proposal",
     "Team lead and AI developer of SiaGas, top 1.2% of 33,093 proposals", 1),
    ("Juara 2 Capture The Flag", "2nd Place, Capture The Flag", "Cyber Community Universitas Gunadarma", "2025",
     "Web security, kriptografi, dan digital forensics", "Web security, cryptography, and digital forensics", 1),
    ("Tahap Wawancara IOC Digital Hackathon", "Interview Stage, IOC Digital Hackathon", "SKK Migas", "2026",
     "Mewakili Universitas Gunadarma lewat PETRUG", "Represented Universitas Gunadarma with PETRUG", 1),
    ("Penerima Beasiswa Adaro Foundation", "Adaro Foundation Scholarship", "Adaro Foundation", "2025",
     "Beasiswa berbasis prestasi akademik", "Merit based scholarship", 0),
    ("Lulus Penuh AI Engineer", "Full Graduate, AI Engineer", "Pijak x IBM SkillsBuild", "2026",
     "Sepuluh kelas, proyek akhir selesai", "Ten courses, final project completed", 0),
    ("Penerima Pendanaan PKM-KC", "PKM-KC Grant Recipient", "Kemdiktisaintek", "2025",
     "Sistem pendeteksi kebocoran gas berbasis IoT dan AI", "IoT and AI gas leak detection system", 0),
    ("Peserta Samsung Innovation Campus Batch 6", "Samsung Innovation Campus Batch 6", "Samsung Indonesia", "2024",
     "Program pemrograman dan problem solving tingkat nasional", "National programming and problem solving program", 0),
]
skills = [
    ("lang", "Bahasa pemrograman", "Languages", ["Python", "Go", "SQL", "Java", "JavaScript", "TypeScript", "HTML", "CSS"]),
    ("ai", "AI dan data", "AI and data", ["TensorFlow", "scikit-learn", "Pandas", "NumPy", "NLP", "Streamlit", "Matplotlib", "Seaborn", "Grafana"]),
    ("backend", "Backend dan database", "Backend and databases", ["Flask", "REST API", "JWT", "MySQL", "PostgreSQL", "MongoDB", "Oracle", "Docker", "Postman"]),
    ("iot", "IoT", "IoT", ["ESP32-S3", "MQTT", "Sensor fusion"]),
    ("tools", "Alat kerja", "Tools", ["GitHub", "Data Studio", "Microsoft Excel", "Jupyter", "Google Colab", "VS Code"]),
]
organizations = [
    ("SxC International Summit 2025", "Staff of Information and Technology", "Staff of Information and Technology", "2025",
     "Panitia bidang IT untuk summit internasional mahasiswa", "IT committee for an international student summit"),
    ("Gunadarma Mengabdi Batch X", "Divisi Building", "Building Division", "2024",
     "Merakit menara PLTBS di Desa Gobang, Rumpin, Bogor, dan menulis buku modul K3", "Built a wind and solar power tower in Gobang Village, Bogor, and wrote its safety module"),
    ("Tim Korsa", "Divisi Public Relations", "Public Relations Division", "2024",
     "Konsep presentasi FTI-EXPO 2024 dan prototipe mesin kapal di SketchUp", "FTI-EXPO 2024 pitch concept and a ship engine prototype in SketchUp"),
    ("ITSOCIART Fest 4.0", "MC dan registrasi", "MC and registration", "2024",
     "Membawakan acara dan memeriksa pendaftaran peserta lomba", "Hosted the event and checked competition registrations"),
    ("Pekayon Onesix Festival 2021", "Divisi Media Partner", "Media Partner Division", "2021",
     "Menjalin dan menegosiasikan kerja sama media", "Secured and negotiated media partnerships"),
]
gallery_text = {
 "lepkom-foto-kelas": ("Foto bersama kelas praktikum Lepkom", "Lepkom practicum class photo"),
 "lepkom-tim-asisten": ("Bersama tim di lobi Universitas Gunadarma", "With the team in the Universitas Gunadarma lobby"),
 "lepkom-suasana-lab": ("Suasana praktikum di laboratorium", "Practicum session in the laboratory"),
 "praktisi-mengajar-ai": ("Asisten Praktisi Mengajar Kecerdasan Artifisial", "Teaching assistant for the AI practitioner class"),
 "sxc-backend-dev": ("Tim Back End Dev SxC International Summit 2025", "Back End Dev team, SxC International Summit 2025"),
 "sxc-meet-the-series": ("Meet the Series, StudentsxCEOs", "Meet the Series, StudentsxCEOs"),
 "pijak-ibm-skillsbuild": ("Pijak x IBM SkillsBuild", "Pijak x IBM SkillsBuild"),
 "kelulusan-pijak-2026": ("Kelulusan Pijak 2026", "Pijak 2026 graduation"),
 "infest-kemenkeu": ("INFEST, Intress Library Festival Kemenkeu", "INFEST, Ministry of Finance library festival"),
 "tim-kemenkeu": ("Bersama tim di Kementerian Keuangan", "With the team at the Ministry of Finance"),
 "gedung-kemenkeu": ("Gedung Kementerian Keuangan", "Ministry of Finance building"),
 "diskusi-perpustakaan": ("Diskusi tim di perpustakaan", "Team discussion at the library"),
 "p3l-kemajuan-proyek": ("Presentasi kemajuan proyek P3L di SMK Tiara Nusa", "P3L progress presentation at SMK Tiara Nusa"),
 "p3l-tim-sekolah": ("Tim P3L bersama pihak sekolah", "The P3L team with the school"),
 "pimnas38-gerbang": ("Gerbang PIMNAS 38, Universitas Hasanuddin", "PIMNAS 38 gate, Universitas Hasanuddin"),
 "pimnas38-pameran-siagas": ("Pameran alat SiaGas di PIMNAS 38", "SiaGas device on show at PIMNAS 38"),
 "pimnas38-tim-siagas": ("Tim SiaGas di PIMNAS 38", "Team SiaGas at PIMNAS 38"),
 "pimnas38-kontingen": ("Kontingen Universitas Gunadarma", "Universitas Gunadarma delegation"),
 "pimnas38-pembukaan": ("Panggung kontingen Gunadarma", "Gunadarma delegation on stage"),
 "pimnas38-makassar": ("Makassar, PIMNAS 38", "Makassar, PIMNAS 38"),
 "pantai-losari": ("Pantai Losari, Makassar", "Losari Beach, Makassar"),
 "kontingen-gunadarma": ("Bersama kontingen Gunadarma", "With the Gunadarma delegation"),
 "presentasi-siagas": ("Presentasi SiaGas", "Presenting SiaGas"),
 "persiapan-pimnas": ("Persiapan implementasi proposal PIMNAS", "PIMNAS proposal implementation briefing"),
 "technofair-cyber-security": ("TechnoFair 12.0, seminar cyber security", "TechnoFair 12.0, cyber security seminar"),
 "tim-usai-kompetisi": ("Bersama tim usai kompetisi", "With the team after a competition"),
 "sxc-summit-2025": ("SxC International Summit 2025", "SxC International Summit 2025"),
 "sxc-tim-panitia": ("Tim panitia SxC Summit 2025", "SxC Summit 2025 committee"),
 "sxc-panitia": ("Panitia SxC Summit 2025", "SxC Summit 2025 crew"),
 "techcareer-expo": ("TechCareer Expo", "TechCareer Expo"),
 "booth-demo": ("Booth demo bersama tim", "Demo booth with the team"),
 "tim-sertifikat": ("Bersama tim dan sertifikat", "With the team and our certificate"),
 "mc-acara": ("Membawakan acara sebagai MC", "Hosting as MC"),
 "kegiatan-lapangan": ("Kegiatan lapangan bersama tim", "Field day with the team"),
 "kelas-lepkom": ("Kelas praktikum Lepkom", "Lepkom practicum class"),
}

BANNED = ["\u2014", "\u2013", "passionate", "leverag", "seamless", "cutting-edge", "unlock", "elevate",
          "journey", "delve", "tapestry", "robust", "inovatif", "mutakhir", "memberdayakan", "holistik", "synerg"]

def check(s, where):
    if not isinstance(s, str):
        return
    low = s.lower()
    for b in BANNED:
        if b in low:
            sys.exit(f"kata terlarang '{b}' di {where}: {s}")
    if s.rstrip().endswith("."):
        sys.exit(f"berakhiran titik di {where}: {s}")

def walk(o, where="root"):
    if isinstance(o, dict):
        for k, v in o.items(): walk(v, f"{where}.{k}")
    elif isinstance(o, (list, tuple)):
        for i, v in enumerate(o): walk(v, f"{where}[{i}]")
    else:
        check(o, where)

for name in ["profile", "links", "stats", "focus", "experiences", "projects", "achievements", "skills", "organizations", "gallery_text"]:
    walk(globals()[name], name)

def q(v):
    if v is None: return "NULL"
    if isinstance(v, int): return str(v)
    return "'" + str(v).replace("'", "''") + "'"
def j(v): return q(json.dumps(v, ensure_ascii=False))

L = ["-- Konten portofolio, dibuat dari database/tools/generate_seed.py",
     "-- Aman dijalankan ulang: tabel konten dikosongkan dulu, pesan kontak tidak disentuh", "BEGIN;"]
for t in ["profile_link", "profile_stat", "focus_area", "experience", "project", "achievement", "skill_group", "organization", "gallery_item", "profile"]:
    L.append(f"DELETE FROM {t};")
p = profile
L.append("INSERT INTO profile (id, full_name, short_name, roles_json, headline_id, headline_en, summary_id, summary_en, location, email, phone, photo, photo_alt, cv_url) VALUES "
         f"(1, {q(p['full_name'])}, {q(p['short_name'])}, {j(p['roles'])}, {q(p['headline_id'])}, {q(p['headline_en'])}, {q(p['summary_id'])}, {q(p['summary_en'])}, {q(p['location'])}, {q(p['email'])}, {q(p['phone'])}, {q(p['photo'])}, {q(p['photo_alt'])}, NULL);")
for i, (label, url, kind) in enumerate(links):
    L.append(f"INSERT INTO profile_link (label, url, kind, sort_order) VALUES ({q(label)}, {q(url)}, {q(kind)}, {i});")
for i, (v, a, b) in enumerate(stats):
    L.append(f"INSERT INTO profile_stat (value, label_id, label_en, sort_order) VALUES ({q(v)}, {q(a)}, {q(b)}, {i});")
for i, (c, ti, te, bi, be) in enumerate(focus):
    L.append(f"INSERT INTO focus_area (code, title_id, title_en, body_id, body_en, sort_order) VALUES ({q(c)}, {q(ti)}, {q(te)}, {q(bi)}, {q(be)}, {i});")
for i, e in enumerate(experiences):
    L.append("INSERT INTO experience (slug, org, role_id, role_en, kind, start_date, end_date, summary_id, summary_en, points_id_json, points_en_json, tags_json, logo, sort_order) VALUES "
             f"({q(e['slug'])}, {q(e['org'])}, {q(e['role_id'])}, {q(e['role_en'])}, {q(e['kind'])}, {q(e['start'])}, {q(e['end'])}, {q(e['summary_id'])}, {q(e['summary_en'])}, {j(e['points_id'])}, {j(e['points_en'])}, {j(e['tags'])}, {q(e['logo'])}, {i});")
for i, x in enumerate(projects):
    L.append("INSERT INTO project (slug, title, subtitle_id, subtitle_en, year, role_id, role_en, summary_id, summary_en, points_id_json, points_en_json, stack_json, image, image_alt, accent, featured, sort_order, repo, evidence, evidence_note_id, evidence_note_en) VALUES "
             f"({q(x['slug'])}, {q(x['title'])}, {q(x['subtitle_id'])}, {q(x['subtitle_en'])}, {q(x['year'])}, {q(x['role_id'])}, {q(x['role_en'])}, {q(x['summary_id'])}, {q(x['summary_en'])}, {j(x['points_id'])}, {j(x['points_en'])}, {j(x['stack'])}, {q(x['image'])}, {q(x['image_alt'])}, {q(x['accent'])}, {x['featured']}, {i}, {q(x.get('repo'))}, {q(x.get('evidence'))}, {q(x.get('evidence_note_id'))}, {q(x.get('evidence_note_en'))});")
for i, (ti, te, iss, y, di, de, h) in enumerate(achievements):
    L.append(f"INSERT INTO achievement (title_id, title_en, issuer, year, detail_id, detail_en, highlight, sort_order) VALUES ({q(ti)}, {q(te)}, {q(iss)}, {q(y)}, {q(di)}, {q(de)}, {h}, {i});")
for i, (c, ni, ne, items) in enumerate(skills):
    L.append(f"INSERT INTO skill_group (code, name_id, name_en, items_json, sort_order) VALUES ({q(c)}, {q(ni)}, {q(ne)}, {j(items)}, {i});")
for i, (o, ri, re_, y, si, se) in enumerate(organizations):
    L.append(f"INSERT INTO organization (org, role_id, role_en, year, summary_id, summary_en, sort_order) VALUES ({q(o)}, {q(ri)}, {q(re_)}, {q(y)}, {q(si)}, {q(se)}, {i});")
i = 0
for slug, m in META.items():
    if "/" in slug: continue
    ci, ce = gallery_text[slug]
    L.append("INSERT INTO gallery_item (slug, src, thumb, width, height, category, year, caption_id, caption_en, sort_order) VALUES "
             f"({q(slug)}, {q('/media/gallery/'+slug+'.webp')}, {q('/media/gallery/'+slug+'-t.webp')}, {m['w']}, {m['h']}, {q(m['category'])}, {q(str(m['year']))}, {q(ci)}, {q(ce)}, {i});")
    i += 1
L.append("COMMIT;")
open(OUT, "w").write("\n".join(L) + "\n")
print("ok", len(L), "baris, galeri", i)
