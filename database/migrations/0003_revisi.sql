-- Revisi konten: tautan repositori dan bukti proyek
ALTER TABLE project ADD COLUMN repo TEXT;
ALTER TABLE project ADD COLUMN evidence TEXT;
ALTER TABLE project ADD COLUMN evidence_note_id TEXT;
ALTER TABLE project ADD COLUMN evidence_note_en TEXT;
-- Kosongkan profil agar server mengisi ulang seluruh konten dari seed.sql saat dijalankan
-- Pesan kontak tidak tersentuh
DELETE FROM profile;
