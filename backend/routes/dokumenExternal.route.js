const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// GET /api/dokumen-external - Ambil data dokumen eksternal (JDIHN) untuk frontend_external
router.get("/", async (req, res) => {
  try {
    const { search = "", jenis = "", tahun = "", page = 1, size = 10 } = req.query;
    const take = Number(size) || 10;
    const skip = ((Number(page) || 1) - 1) * take;

    const where = {};
    if (search) {
      where.OR = [
        { judul: { contains: String(search), mode: "insensitive" } },
        { nomor: { contains: String(search), mode: "insensitive" } },
      ];
    }
    if (jenis) {
      where.jenis = { equals: String(jenis), mode: "insensitive" };
    }
    if (tahun) {
      where.tahun = String(tahun);
    }

    const [items, totalItems] = await Promise.all([
      prisma.dokumen_external.findMany({
        where,
        orderBy: { id: "desc" },
        take,
        skip,
      }),
      prisma.dokumen_external.count({ where }),
    ]);

    return res.json({
      success: true,
      data: items,
      totalItems,
      totalPages: Math.ceil(totalItems / take) || 1,
    });
  } catch (err) {
    console.error("Error GET /api/dokumen-external:", err);
    return res.status(500).json({ success: false, message: "Gagal mengambil data dokumen eksternal" });
  }
});

module.exports = router;
