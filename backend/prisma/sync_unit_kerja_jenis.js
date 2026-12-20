require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const pool = require("../config/database");

async function main() {
  await pool.query(
    "UPDATE users SET unit_kerja = 'Sekretariat Utama' WHERE id = 33 AND (unit_kerja IS NULL OR unit_kerja = '')"
  );
  await pool.query(
    "UPDATE users SET unit_kerja = 'Biro Hukum dan Peraturan Perundang-undangan' WHERE id = 37 AND (unit_kerja IS NULL OR unit_kerja = '')"
  );
  await pool.query(
    "UPDATE draft_peraturan SET jenis = CASE WHEN id % 3 = 0 THEN 'Non Program Penyusunan Peraturan' ELSE 'Program Penyusunan Peraturan' END WHERE jenis IS NULL OR jenis NOT IN ('Program Penyusunan Peraturan', 'Non Program Penyusunan Peraturan')"
  );
  await pool.query(
    `UPDATE draft_peraturan
     SET pemrakarsa = CASE
       WHEN pemrakarsa ~ '^[0-9]+$' THEN pemrakarsa
       WHEN pemrakarsa ILIKE '%dalam negeri%' THEN '3'
       WHEN pemrakarsa ILIKE '%luar negeri%' THEN '4'
       WHEN pemrakarsa ILIKE '%kontra%' THEN '5'
       WHEN pemrakarsa ILIKE '%ekonomi%' THEN '6'
       WHEN pemrakarsa ILIKE '%teknologi%' THEN '7'
       WHEN pemrakarsa ILIKE '%komunikasi%' THEN '8'
       WHEN pemrakarsa ILIKE '%inspektorat%' THEN '9'
       WHEN pemrakarsa ILIKE '%stin%' THEN '10'
       WHEN pemrakarsa ILIKE '%sekretariat%' THEN '1'
       ELSE '2'
     END`
  );
  const u = await pool.query(
    "SELECT id, nama, role, unit_kerja FROM users WHERE deleted_at IS NULL ORDER BY id"
  );
  console.log("UPDATED USERS:", JSON.stringify(u.rows));
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
