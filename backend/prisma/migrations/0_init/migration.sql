-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "ai_chat_sessions" (
    "id" VARCHAR(255) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "conversation" JSONB DEFAULT '[]',
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_chat_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "berita" (
    "berita_id" SERIAL NOT NULL,
    "judul" VARCHAR(255) NOT NULL,
    "tanggal_berita" DATE NOT NULL,
    "penulis" VARCHAR(150) NOT NULL,
    "gambar" VARCHAR(255),
    "isi_berita" TEXT NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "views" INTEGER,
    "kategori_id" INTEGER,

    CONSTRAINT "berita_pkey" PRIMARY KEY ("berita_id")
);

-- CreateTable
CREATE TABLE "dokumen_external" (
    "id" SERIAL NOT NULL,
    "source_id" VARCHAR(100) NOT NULL,
    "jenis" VARCHAR(100),
    "judul" TEXT,
    "nomor" VARCHAR(100),
    "tahun" VARCHAR(10),
    "status" VARCHAR(100),
    "url_detail" TEXT,
    "url_dokumen" TEXT,
    "url_dokumen_lain" TEXT,
    "raw_json" TEXT,
    "scraped_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dokumen_external_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dokumen_hukum" (
    "id" BIGSERIAL NOT NULL,
    "judul" TEXT NOT NULL,
    "nomor" VARCHAR(100),
    "tahun" INTEGER NOT NULL,
    "file_abstrak" TEXT,
    "file_dokumen" TEXT,
    "tempat_penetapan" VARCHAR(255) NOT NULL,
    "tanggal_penetapan" DATE,
    "tanggal_pengundangan" DATE,
    "tanggal_berlaku" DATE,
    "sumber" TEXT,
    "dilihat" INTEGER NOT NULL DEFAULT 0,
    "download" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),
    "pemrakarsa" VARCHAR(255),
    "penanggung_jawab" VARCHAR(255),
    "nomor_rancangan" VARCHAR(255),
    "urgensi" TEXT,
    "dasar_hukum" TEXT,
    "ringkasan" TEXT,
    "draft_id" INTEGER,
    "dokumen_terkait_id" INTEGER,
    "catatan_status_relasi" TEXT,
    "kategori_id" INTEGER,
    "tipe_dokumen_id" INTEGER,
    "bidang_id" INTEGER,
    "subjek_id" INTEGER,
    "status_id" INTEGER,

    CONSTRAINT "dokumen_hukum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "draft_peraturan" (
    "id" SERIAL NOT NULL,
    "judul" VARCHAR(500) NOT NULL,
    "nomor_rancangan" VARCHAR(100),
    "tahun" INTEGER NOT NULL,
    "pemrakarsa" VARCHAR(255),
    "penanggung_jawab" VARCHAR(255),
    "tahapan" VARCHAR(100) NOT NULL DEFAULT 'Penyusunan Draft Awal',
    "status" VARCHAR(50) NOT NULL DEFAULT 'Draft',
    "tanggal_pengajuan" DATE,
    "target_penetapan" DATE,
    "ringkasan" TEXT,
    "catatan_revisi" TEXT,
    "file_draft" VARCHAR(255),
    "file_naskah_akademik" VARCHAR(255),
    "dilihat" INTEGER DEFAULT 0,
    "download" INTEGER DEFAULT 0,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),
    "catatan_harmonisasi" TEXT,
    "status_harmonisasi" VARCHAR(50) DEFAULT 'Belum Diharmonisasi',
    "tanggal_harmonisasi" TIMESTAMP(6),
    "file_harmonisasi" VARCHAR(255),
    "nomor_penetapan" VARCHAR(100),
    "tanggal_penetapan" DATE,
    "file_dokumen_final" VARCHAR(255),
    "id_dokumen_hukum_terbit" INTEGER,
    "tempat_penetapan" VARCHAR(150),
    "sumber" TEXT,
    "urgensi" TEXT,
    "dasar_hukum" TEXT,
    "catatan_verifikasi" TEXT,
    "tanggal_pengundangan" DATE,
    "tanggal_berlaku" DATE,
    "status_penunjukan_pejabat" VARCHAR(50) DEFAULT 'Draft',
    "harmonisasi_chat_history" JSONB,
    "harmonisasi_conflict_findings" JSONB,
    "harmonisasi_warning_alert" TEXT,
    "riwayat_penolakan_persetujuan" JSONB,
    "kategori_id" INTEGER,
    "bidang_id" INTEGER,
    "tipe_dokumen_id" INTEGER,
    "subjek_id" INTEGER,
    "status_dokumen_id" INTEGER,
    "jenis" VARCHAR(255),
    "file_memorandum" VARCHAR(255),
    "created_by" INTEGER,

    CONSTRAINT "draft_peraturan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "draft_peraturan_pembahasan" (
    "id" SERIAL NOT NULL,
    "draft_id" INTEGER NOT NULL,
    "judul_rapat" VARCHAR(255) NOT NULL,
    "tanggal_rapat" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_DATE,
    "file_notulensi" VARCHAR(255),
    "keterangan" TEXT,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "lokasi" VARCHAR(255),

    CONSTRAINT "draft_peraturan_pembahasan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "draft_peraturan_persetujuan" (
    "id" SERIAL NOT NULL,
    "draft_id" INTEGER NOT NULL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'Menunggu',
    "catatan" TEXT,
    "tanggal_persetujuan" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "file_lampiran" VARCHAR(255),
    "user_id" BIGINT,

    CONSTRAINT "draft_peraturan_persetujuan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "galeri" (
    "galeri_id" SERIAL NOT NULL,
    "judul" VARCHAR(255),
    "keterangan" TEXT,
    "media_url" TEXT,
    "status" BOOLEAN DEFAULT true,
    "tanggal" DATE DEFAULT CURRENT_DATE,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "galeri_pkey" PRIMARY KEY ("galeri_id")
);

-- CreateTable
CREATE TABLE "kontak" (
    "kontak_id" BIGSERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "subject" VARCHAR(255) NOT NULL,
    "pesan" TEXT NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kontak_pkey" PRIMARY KEY ("kontak_id")
);

-- CreateTable
CREATE TABLE "master_bidang_hukum" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_bidang_hukum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_kategori_berita" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_kategori_berita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_kategori_dokumen" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_kategori_dokumen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_status_dokumen" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_status_dokumen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_subjek_dokumen" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_subjek_dokumen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_tipe_dokumen" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_tipe_dokumen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengaturan" (
    "id" SERIAL NOT NULL,
    "struktur_organisasi" TEXT,
    "tentang" TEXT,
    "sejarah" TEXT,
    "dasar_hukum" TEXT,
    "jdih_perwakilan" TEXT,
    "alamat" TEXT,
    "no_hp" VARCHAR(30),
    "email" VARCHAR(150),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengaturan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengunjung" (
    "pengunjung_id" SERIAL NOT NULL,
    "visitor_id" VARCHAR(100) NOT NULL,
    "ip_address" VARCHAR(100),
    "user_agent" TEXT,
    "tanggal" DATE NOT NULL DEFAULT CURRENT_DATE,
    "hits" INTEGER NOT NULL DEFAULT 1,
    "last_seen" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengunjung_pkey" PRIMARY KEY ("pengunjung_id")
);

-- CreateTable
CREATE TABLE "slider" (
    "slider_id" SERIAL NOT NULL,
    "gambar" VARCHAR(255),
    "judul" VARCHAR(255) NOT NULL,
    "keterangan" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "slider_pkey" PRIMARY KEY ("slider_id")
);

-- CreateTable
CREATE TABLE "survey_jawaban" (
    "survey_jawaban_id" SERIAL NOT NULL,
    "survey_pertanyaan_id" INTEGER,
    "jawaban" VARCHAR(50) NOT NULL,
    "nilai" INTEGER NOT NULL,
    "ip_address" VARCHAR(100),
    "user_agent" TEXT,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "dokumen_hukum_id" INTEGER,

    CONSTRAINT "survey_jawaban_pkey" PRIMARY KEY ("survey_jawaban_id")
);

-- CreateTable
CREATE TABLE "survey_pertanyaan" (
    "survey_pertanyaan_id" SERIAL NOT NULL,
    "pertanyaan" TEXT NOT NULL,
    "status" BOOLEAN DEFAULT true,
    "urutan" INTEGER DEFAULT 0,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "tipe_survey" VARCHAR(50) DEFAULT 'layanan',

    CONSTRAINT "survey_pertanyaan_pkey" PRIMARY KEY ("survey_pertanyaan_id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "sid" VARCHAR NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "role" VARCHAR(50) NOT NULL,
    "foto" VARCHAR(255),
    "created_at" TIMESTAMP(6),
    "updated_at" TIMESTAMP(6),
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_dokumen_list_source_id" ON "dokumen_external"("source_id");

-- CreateIndex
CREATE INDEX "ix_dokumen_external_source_id" ON "dokumen_external"("source_id");

-- CreateIndex
CREATE INDEX "idx_draft_peraturan_deleted_at" ON "draft_peraturan"("deleted_at");

-- CreateIndex
CREATE INDEX "idx_draft_peraturan_status" ON "draft_peraturan"("status");

-- CreateIndex
CREATE INDEX "idx_draft_peraturan_tahapan" ON "draft_peraturan"("tahapan");

-- CreateIndex
CREATE INDEX "idx_draft_peraturan_tahun" ON "draft_peraturan"("tahun");

-- CreateIndex
CREATE UNIQUE INDEX "master_bidang_hukum_nama_key" ON "master_bidang_hukum"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "master_kategori_berita_nama_key" ON "master_kategori_berita"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "master_kategori_dokumen_nama_key" ON "master_kategori_dokumen"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "master_status_dokumen_nama_key" ON "master_status_dokumen"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "master_subjek_dokumen_nama_key" ON "master_subjek_dokumen"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "master_tipe_dokumen_nama_key" ON "master_tipe_dokumen"("nama");

-- CreateIndex
CREATE INDEX "idx_pengunjung_last_seen" ON "pengunjung"("last_seen");

-- CreateIndex
CREATE INDEX "idx_pengunjung_tanggal" ON "pengunjung"("tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "pengunjung_visitor_tanggal_unique" ON "pengunjung"("visitor_id", "tanggal");

-- CreateIndex
CREATE INDEX "IDX_session_expire" ON "user_sessions"("expire");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "berita" ADD CONSTRAINT "berita_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "master_kategori_berita"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_hukum" ADD CONSTRAINT "dokumen_hukum_bidang_id_fkey" FOREIGN KEY ("bidang_id") REFERENCES "master_bidang_hukum"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_hukum" ADD CONSTRAINT "dokumen_hukum_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "master_kategori_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_hukum" ADD CONSTRAINT "dokumen_hukum_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "master_status_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_hukum" ADD CONSTRAINT "dokumen_hukum_subjek_id_fkey" FOREIGN KEY ("subjek_id") REFERENCES "master_subjek_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_hukum" ADD CONSTRAINT "dokumen_hukum_tipe_dokumen_id_fkey" FOREIGN KEY ("tipe_dokumen_id") REFERENCES "master_tipe_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draft_peraturan" ADD CONSTRAINT "draft_peraturan_bidang_id_fkey" FOREIGN KEY ("bidang_id") REFERENCES "master_bidang_hukum"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draft_peraturan" ADD CONSTRAINT "draft_peraturan_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "master_kategori_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draft_peraturan" ADD CONSTRAINT "draft_peraturan_status_dokumen_id_fkey" FOREIGN KEY ("status_dokumen_id") REFERENCES "master_status_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draft_peraturan" ADD CONSTRAINT "draft_peraturan_subjek_id_fkey" FOREIGN KEY ("subjek_id") REFERENCES "master_subjek_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draft_peraturan" ADD CONSTRAINT "draft_peraturan_tipe_dokumen_id_fkey" FOREIGN KEY ("tipe_dokumen_id") REFERENCES "master_tipe_dokumen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draft_peraturan_pembahasan" ADD CONSTRAINT "draft_peraturan_pembahasan_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "draft_peraturan"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "draft_peraturan_persetujuan" ADD CONSTRAINT "draft_peraturan_persetujuan_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "draft_peraturan"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "draft_peraturan_persetujuan" ADD CONSTRAINT "fk_draft_persetujuan_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_jawaban" ADD CONSTRAINT "survey_jawaban_survey_pertanyaan_id_fkey" FOREIGN KEY ("survey_pertanyaan_id") REFERENCES "survey_pertanyaan"("survey_pertanyaan_id") ON DELETE CASCADE ON UPDATE NO ACTION;

