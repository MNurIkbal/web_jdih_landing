const prisma = require("../config/prisma");

const serializeUnitKerja = (row) =>
  row ? { ...row, unit_kerja_id: Number(row.unit_kerja_id) } : row;

exports.getUnitKerja = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
    const search = (req.query.search || "").trim();
    const skip = (page - 1) * limit;

    const where = search
      ? { nama: { contains: search, mode: "insensitive" } }
      : {};

    const [total, data] = await Promise.all([
      prisma.unit_kerja.count({ where }),
      prisma.unit_kerja.findMany({
        where,
        orderBy: { unit_kerja_id: "desc" },
        skip,
        take: limit,
      }),
    ]);

    res.json({
      data: data.map(serializeUnitKerja),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createUnitKerja = async (req, res) => {
  try {
    const nama = String(req.body?.nama || "").trim();
    if (!nama) {
      return res.status(400).json({ message: "Nama unit kerja wajib diisi" });
    }

    const existing = await prisma.unit_kerja.findFirst({
      where: { nama: { equals: nama, mode: "insensitive" } },
    });
    if (existing) {
      return res.status(409).json({ message: "Nama unit kerja sudah terdaftar" });
    }

    const created = await prisma.unit_kerja.create({
      data: { nama },
    });

    res.status(201).json({
      message: "Unit kerja berhasil ditambahkan",
      data: serializeUnitKerja(created),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateUnitKerja = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ message: "ID unit kerja tidak valid" });
    }

    const nama = String(req.body?.nama || "").trim();
    if (!nama) {
      return res.status(400).json({ message: "Nama unit kerja wajib diisi" });
    }

    const existing = await prisma.unit_kerja.findUnique({
      where: { unit_kerja_id: id },
    });
    if (!existing) {
      return res.status(404).json({ message: "Unit kerja tidak ditemukan" });
    }

    const duplicate = await prisma.unit_kerja.findFirst({
      where: {
        nama: { equals: nama, mode: "insensitive" },
        NOT: { unit_kerja_id: id },
      },
    });
    if (duplicate) {
      return res.status(409).json({ message: "Nama unit kerja sudah terdaftar" });
    }

    const updated = await prisma.unit_kerja.update({
      where: { unit_kerja_id: id },
      data: { nama },
    });

    res.json({
      message: "Unit kerja berhasil diperbarui",
      data: serializeUnitKerja(updated),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteUnitKerja = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ message: "ID unit kerja tidak valid" });
    }

    const existing = await prisma.unit_kerja.findUnique({
      where: { unit_kerja_id: id },
    });
    if (!existing) {
      return res.status(404).json({ message: "Unit kerja tidak ditemukan" });
    }

    // Cek relasi ke tabel users berdasarkan unit_kerja atau nama
    const usedByUser = await prisma.users.findFirst({
      where: {
        deleted_at: null,
        OR: [
          { unit_kerja: { equals: existing.nama, mode: "insensitive" } },
          { nama: { equals: existing.nama, mode: "insensitive" } },
        ],
      },
    });
    if (usedByUser) {
      return res.status(400).json({
        message: "Unit kerja tidak dapat dihapus karena sudah digunakan oleh user",
      });
    }

    await prisma.unit_kerja.delete({
      where: { unit_kerja_id: id },
    });

    res.json({ message: "Unit kerja berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
