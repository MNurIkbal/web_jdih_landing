require("dotenv").config({ path: __dirname + "/../.env" });
const db = require("../config/database");
const bcrypt = require("bcrypt");

async function seed() {
  console.log("Menjalankan seeder database JDIH...");

  try {
    const hashedPassword = await bcrypt.hash("password123", 10);

    // 1. Seed Users (Superadmin, Admin, Unit Kerja)
    await db.query(
      `
      INSERT INTO users (nama, email, password, role, created_at, updated_at)
      VALUES
        ('Superadmin JDIH', 'superadmin@jdih.bin.go.id', $1, 'superadmin', NOW(), NOW()),
        ('Admin Verifikator', 'admin@jdih.bin.go.id', $1, 'admin', NOW(), NOW()),
        ('Unit Kerja Biro Hukum', 'unitkerja@jdih.bin.go.id', $1, 'pengguna', NOW(), NOW())
      ON CONFLICT (email) DO NOTHING;
    `,
      [hashedPassword]
    );

    // 2. Seed Dummy Pengajuan Peraturan
    await db.query(`
      INSERT INTO draft_peraturan (
        judul, kategori, jenis, unit_kerja, tahapan, status, created_at, updated_at
      )
      VALUES
        ('Rancangan Peraturan Kepala BIN tentang Pengelolaan Arsip Digital', 'Peraturan', 'Peraturan Kepala', 'Biro Hukum', 'Pengajuan', 'Draft', NOW(), NOW()),
        ('Rancangan Instruksi Kepala BIN tentang Keamanan Informasi Internal', 'Instruksi', 'Instruksi', 'Direktorat Keamanan Siber', 'Persetujuan', 'Persetujuan', NOW(), NOW()),
        ('Rancangan Keputusan Kepala BIN tentang Standar Operasional JDIH', 'Keputusan', 'Keputusan', 'Pusat Data & Informasi', 'Harmonisasi', 'Pembahasan & Harmonisasi', NOW(), NOW())
      ON CONFLICT DO NOTHING;
    `);

    console.log("Seeder database JDIH selesai!");
    process.exit(0);
  } catch (err) {
    console.error("Seeder error:", err);
    process.exit(1);
  }
}

seed();
