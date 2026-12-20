const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// GET /api/dokumen-external - Ambil data dokumen eksternal (JDIHN) untuk frontend_external
router.get("/", async (req, res) => {
  try {
    const {
      search = "",
      jenis = "",
      kategori = "",
      tahun = "",
      page = 1,
      size = 10,
    } = req.query;
    const currentPage = Math.max(1, Number(page) || 1);
    const take = Math.max(1, Number(size) || 10);
    const offset = (currentPage - 1) * take;

    const conditions = [];
    const values = [];
    let idx = 1;

    if (search && String(search).trim()) {
      conditions.push(`(
        judul ILIKE $${idx}
        OR nomor ILIKE $${idx}
        OR jenis ILIKE $${idx}
        OR sumber ILIKE $${idx}
        OR asal_dokumen ILIKE $${idx}
      )`);
      values.push(`%${String(search).trim()}%`);
      idx++;
    }

    const jenisFilter = String(jenis || kategori || "").trim();
    if (jenisFilter) {
      conditions.push(`LOWER(TRIM(jenis)) = LOWER(TRIM($${idx}))`);
      values.push(jenisFilter);
      idx++;
    }

    if (tahun && String(tahun).trim()) {
      conditions.push(`tahun = $${idx}`);
      values.push(String(tahun).trim());
      idx++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const [dataRes, countRes] = await Promise.all([
      pool.query(
        `SELECT * FROM dokumen_external ${whereClause} ORDER BY id DESC LIMIT $${idx} OFFSET $${idx + 1}`,
        [...values, take, offset]
      ),
      pool.query(
        `SELECT COUNT(*) AS total FROM dokumen_external ${whereClause}`,
        values
      ),
    ]);

    const totalItems = Number(countRes.rows[0]?.total || 0);
    const totalPages = Math.ceil(totalItems / take) || 1;

    return res.json({
      success: true,
      data: dataRes.rows,
      totalItems,
      totalPages,
      pagination: {
        page: currentPage,
        size: take,
        total: totalItems,
        totalPages,
      },
    });
  } catch (err) {
    console.error("Error GET /api/dokumen-external:", err);
    return res.status(500).json({ success: false, message: "Gagal mengambil data dokumen eksternal" });
  }
});

// GET /api/dokumen-external/filters - Ambil opsi filter grouped (jenis & tahun) dari dokumen_external
router.get("/filters", async (_req, res) => {
  try {
    const [jenisRes, tahunRes] = await Promise.all([
      pool.query(
        `SELECT TRIM(jenis) AS val
         FROM dokumen_external
         WHERE jenis IS NOT NULL AND TRIM(jenis) <> ''
         GROUP BY TRIM(jenis)
         ORDER BY TRIM(jenis) ASC`
      ),
      pool.query(
        `SELECT TRIM(tahun) AS val
         FROM dokumen_external
         WHERE tahun IS NOT NULL AND TRIM(tahun) <> ''
         GROUP BY TRIM(tahun)
         ORDER BY TRIM(tahun) DESC`
      ),
    ]);

    return res.json({
      success: true,
      data: {
        jenis: jenisRes.rows.map((r) => r.val),
        tahun: tahunRes.rows.map((r) => r.val),
      },
    });
  } catch (err) {
    console.error("Error GET /api/dokumen-external/filters:", err);
    return res.status(500).json({ success: false, message: "Gagal mengambil opsi filter dokumen eksternal" });
  }
});

// GET /api/dokumen-external/:id - Detail dokumen eksternal by ID
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: "ID tidak valid" });
    }

    const result = await pool.query(
      `SELECT * FROM dokumen_external WHERE id = $1 LIMIT 1`,
      [id]
    );
    const row = result.rows[0];
    if (!row) {
      return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan" });
    }

    let extra = {};
    if (row.raw_json) {
      try {
        extra = JSON.parse(row.raw_json);
      } catch {}
    }

    return res.json({
      success: true,
      data: {
        ...extra,
        ...row,
      },
    });
  } catch (err) {
    console.error("Error GET /api/dokumen-external/:id:", err);
    return res.status(500).json({ success: false, message: "Gagal mengambil detail dokumen eksternal" });
  }
});

// POST /api/dokumen-external/:id/preview - Tambah counter dilihat +1
router.post("/:id/preview", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: "ID tidak valid" });
    }
    const { rows } = await pool.query(
      `UPDATE dokumen_external
       SET dilihat = COALESCE(dilihat, 0) + 1
       WHERE id = $1
       RETURNING id, dilihat, download`,
      [id]
    );
    if (!rows[0]) {
      return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan" });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("Error POST /api/dokumen-external/:id/preview:", err);
    return res.status(500).json({ success: false, message: "Gagal memperbarui counter dilihat" });
  }
});

// POST /api/dokumen-external/:id/download - Tambah counter download +1
router.post("/:id/download", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: "ID tidak valid" });
    }
    const { rows } = await pool.query(
      `UPDATE dokumen_external
       SET download = COALESCE(download, 0) + 1
       WHERE id = $1
       RETURNING id, dilihat, download`,
      [id]
    );
    if (!rows[0]) {
      return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan" });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("Error POST /api/dokumen-external/:id/download:", err);
    return res.status(500).json({ success: false, message: "Gagal memperbarui counter download" });
  }
});

module.exports = router;
