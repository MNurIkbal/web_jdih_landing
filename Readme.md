# Portal JDIH Badan Intelijen Negara (BIN)

Sistem Jaringan Dokumentasi dan Informasi Hukum (JDIH) terpadu di lingkungan Badan Intelijen Negara (BIN) yang mencakup portal publik, portal admin internal, layanan AI Asisten Hukum (**AI LARAS**), serta modul harmonisasi dan pembentukan peraturan perundang-undangan.

---

## 1. Arsitektur Aplikasi

Aplikasi ini dibangun menggunakan arsitektur **decoupled (Frontend & Backend terpisah)** dengan komponen utama sebagai berikut:

```text
web_jdih_landing/
├── frontend_external/     # Portal Publik JDIH (Next.js App Router, Tailwind CSS)
├── frontend_internal/     # Portal Admin & Unit Kerja (Next.js App Router, TanStack Query, ApexCharts)
├── backend/               # REST API Server (Express.js, Multer, JWT/Session, Prisma + PostgreSQL)
└── web_scrapping/         # Crawler & Scraper Dokumen Hukum Eksternal (Python)
```

### A. Frontend Internal (`frontend_internal`)
- **Teknologi**: Next.js (App Router), React, TypeScript, Tailwind CSS, TanStack React Query, ApexCharts, CKEditor.
- **Fungsi**:
  - Dashboard analitik regulasi dan monitoring progres real-time.
  - Manajemen pengajuan, persetujuan, klasifikasi Prosun/Non-Prosun, pembahasan & uji harmonisasi berbasis AI, serta penetapan peraturan.
  - Manajemen repositori Dokumen Hukum, Berita, Galeri, Slider, Survey, Pengguna, dan Pengaturan (sesuai RBAC).
  - Asisten AI **LARAS** untuk konsultasi dan penelaahan dokumen hukum.

### B. Frontend External (`frontend_external`)
- **Teknologi**: Next.js (App Router), Tailwind CSS.
- **Fungsi**:
  - Landing page publik JDIH BIN.
  - Pencarian dan pratinjau produk hukum yang telah berstatus **Berlaku / Publikasi**.
  - Informasi berita, galeri, kontak, serta pengisian survey kepuasan layanan dan dokumen.

### C. Backend (`backend`)
- **Teknologi**: Node.js, Express.js, PostgreSQL, Prisma ORM (`prisma/schema.prisma`), Redis/Session, Multer.
- **Struktur**:
  - `routes/` — Definisi endpoint API dan proteksi middleware (`authMiddleware`, `requireRole`).
  - `controllers/` — Penanganan request/response HTTP dan validasi input.
  - `services/` — Logika bisnis aplikasi.
  - `repositories/` — Akses data ke database PostgreSQL.
  - `prisma/` — Schema database (`schema.prisma`), baseline migration (`migrations/0_init/migration.sql`), dan seeder (`seed.js`).
  - `uploads/` — Penyimpanan berkas PDF/gambar (rancangan peraturan, notulensi, dokumentasi rapat, dokumen hukum).

### D. Web Scraping (`web_scrapping`)
- **Teknologi**: Python (`jdihn_crawler.py`).
- **Fungsi**: Mengambil metadata dan tautan dokumen hukum dari sumber eksternal ke tabel `dokumen_external` di database `jdih`.

---

## 2. Role & Hak Akses (RBAC)

1. **Superadmin (`superadmin`)**
   - Akses penuh ke seluruh menu manajemen portal (Dashboard, Dokumen Hukum, Berita, Slider, Galeri, Survey Layanan, Survey Dokumen, Pengguna, Kontak, Pengaturan).
2. **Admin / Verifikator (`admin`)**
   - Mengelola proses pembentukan peraturan (**Dashboard**, **Pengajuan Peraturan**, **Monitoring Progres**, **Dokumen Hukum**).
   - Memverifikasi usulan (Setujui/Tolak), mengklasifikasikan Prosun/Non-Prosun, menjalankan Uji Harmonisasi AI, mencatat hasil rapat pembahasan, serta menetapkan & mempublikasikan peraturan.
3. **Unit Kerja / Pemohon (`pengguna`)**
   - Mengajukan rancangan peraturan baru pada **Tahap 1 (Pengajuan)** dan memantau progres pada **Tahap 2–5** secara *view-only* (melalui menu Dashboard, Pengajuan Peraturan, Monitoring Progres, dan Dokumen Hukum).

---

## 3. Bisnis Proses Pembentukan Peraturan (5 Tahapan)

Alur pengajuan hingga publikasi peraturan di Portal Admin JDIH terdiri dari **5 tahapan berurutan**:

1. **Tahap 1 — Pengajuan (`Draft`)**
   - Unit Kerja menginput data rancangan (Judul, Kategori, Jenis, Unit Kerja) serta mengunggah dokumen pendukung (Memorandum Pimpinan, Rancangan Peraturan dan Keputusan, dan Berkas Pendukung).
2. **Tahap 2 — Persetujuan (`Persetujuan`)**
   - Admin meninjau kelengkapan berkas usulan.
   - Jika disetujui, Admin melanjutkan dokumen ke Tahap 3. Jika ditolak, proses dihentikan beserta catatan penolakan.
3. **Tahap 3 — Daftar Program Penyusunan & Non-Program Penyusunan (`Pembahasan`)**
   - Admin mengklasifikasikan rancangan sebagai **Program Penyusunan (Prosun)** atau **Non-Program Penyusunan (Non-Prosun)** sebelum masuk ke Tahap 4.
4. **Tahap 4 — Pembahasan & Harmonisasi (`Harmonisasi`)**
   - **Uji Harmonisasi AI**: Membandingkan naskah PDF rancangan terhadap regulasi yang terpublikasi di database JDIH (Harmonisasi Vertikal, Horizontal, dan Teknik Penyusunan).
   - **Pembahasan Rapat**: Admin dapat menambahkan riwayat rapat pembahasan (metode Offline/Online, tanggal & jam rapat, lokasi/link meeting, dokumentasi/evidence rapat, catatan notulensi, dan file PDF notulensi) serta melakukan uji harmonisasi khusus terhadap dokumen pembahasan.
   - Setelah minimal terdapat 1 data pembahasan, Admin dapat melanjutkan ke Tahap 5.
5. **Tahap 5 — Penetapan (`Penetapan` / `Ditetapkan`)**
   - Admin mengisi Nomor Peraturan Resmi, Tanggal Penetapan, Tempat Penetapan, Tanggal Berlaku, Sumber, Subject, dan Status Dokumen.
   - Setelah ditetapkan, dokumen otomatis dipublikasikan ke repositori **Dokumen Hukum** dan tahapan sebelumnya dikunci dari perubahan lebih lanjut.

---

## 4. Menjalankan Proyek Secara Lokal

### Backend (`backend/`)
```bash
cd backend
npm install
npm run seed        # Mengisi data dummy awal
npm run dev         # Menjalankan server Express.js (port 8080)
```

### Frontend Internal (`frontend_internal/`)
```bash
cd frontend_internal
npm install
npm run dev         # Menjalankan Portal Admin (port 3000)
```

### Frontend External (`frontend_external/`)
```bash
cd frontend_external
npm install
npm run dev         # Menjalankan Portal Publik
```




file 
next.config.mjs
session.js (backend)
app.js
authcontroller.js
res.cookie("access_token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none", harusnya lax
      maxAge: 1000 * 60 * 60 * 8,
      path: "/",
    });
ada 
 allowedDevOrigins: [
    "twistable-rhetorical-chantal.ngrok-free.dev",
  ],