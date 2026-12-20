require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const units = [
  "Sekretariat Utama",
  "Biro Hukum dan Peraturan Perundang-undangan",
  "Deputi Bidang Intelijen Dalam Negeri",
  "Deputi Bidang Intelijen Luar Negeri",
  "Deputi Bidang Kontra Intelijen",
  "Deputi Bidang Intelijen Ekonomi",
  "Deputi Bidang Intelijen Teknologi",
  "Deputi Bidang Komunikasi dan Informasi",
  "Inspektorat Utama",
  "Sekolah Tinggi Intelijen Negara (STIN)",
];

async function main() {
  for (const nama of units) {
    await prisma.$executeRawUnsafe(
      `INSERT INTO unit_kerja (nama, created_at, updated_at) VALUES ($1, NOW(), NOW()) ON CONFLICT (nama) DO NOTHING`,
      nama
    );
  }
  console.log("Seeded 10 unit_kerja");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
