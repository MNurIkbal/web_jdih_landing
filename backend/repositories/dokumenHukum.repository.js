const pool = require("../config/database");

const MASTER_JOINS = `
    LEFT JOIN master_kategori_dokumen mk ON d.kategori_id = mk.id
    LEFT JOIN master_tipe_dokumen mt ON d.tipe_dokumen_id = mt.id
    LEFT JOIN master_bidang_hukum mb ON d.bidang_id = mb.id
    LEFT JOIN master_subjek_dokumen msj ON d.subjek_id = msj.id
    LEFT JOIN master_status_dokumen mst ON d.status_id = mst.id
`;

const MASTER_SELECT = `
    d.kategori_id,
    COALESCE(mk.nama, '') AS kategori,
    d.bidang_id,
    COALESCE(mb.nama, '') AS bidang,
    d.tipe_dokumen_id,
    COALESCE(mt.nama, '') AS tipe_dokumen,
    d.subjek_id,
    COALESCE(msj.nama, '') AS subjek,
    d.status_id,
    COALESCE(mst.nama, '') AS status
`;

/**
 * Resolve nilai input (bisa berupa ID numerik atau nama string) ke ID pada tabel master.
 */
const resolveMasterId = async (table, value) => {
    if (value === undefined || value === null || String(value).trim() === "") {
        return null;
    }

    const strVal = String(value).trim();
    if (/^\d+$/.test(strVal)) {
        const num = Number(strVal);
        if (Number.isInteger(num) && num > 0) {
            return num;
        }
    }

    const existing = await pool.query(
        `SELECT id FROM ${table} WHERE LOWER(TRIM(nama)) = LOWER(TRIM($1)) LIMIT 1`,
        [strVal]
    );
    if (existing.rows[0]) {
        return existing.rows[0].id;
    }

    const inserted = await pool.query(
        `INSERT INTO ${table} (nama) VALUES ($1) ON CONFLICT (nama) DO UPDATE SET nama = EXCLUDED.nama RETURNING id`,
        [strVal]
    );
    return inserted.rows[0]?.id || null;
};

// GET ALL
const findAll = async ({
    search = "",
    page = 1,
    size = 10,
    status = "",
    userRole = "",
    createdBy = null,
}) => {
    const offset = (page - 1) * size;
    const conditions = ["d.deleted_at IS NULL"];
    const values = [];
    let idx = 1;

    if (search && search.trim()) {
        conditions.push(`(
            d.judul ILIKE $${idx}
            OR mk.nama ILIKE $${idx}
            OR d.nomor ILIKE $${idx}
            OR mb.nama ILIKE $${idx}
            OR mt.nama ILIKE $${idx}
            OR msj.nama ILIKE $${idx}
            OR dp.jenis ILIKE $${idx}
            OR uk.nama ILIKE $${idx}
            OR d.pemrakarsa ILIKE $${idx}
        )`);
        values.push(`%${search.trim()}%`);
        idx++;
    }

    if (status && status.trim()) {
        if (/^\d+$/.test(status.trim())) {
            conditions.push(`d.status_id = $${idx}`);
            values.push(Number(status.trim()));
        } else {
            conditions.push(`mst.nama = $${idx}`);
            values.push(status.trim());
        }
        idx++;
    }

    if (String(userRole).toLowerCase() === "pengguna") {
        if (createdBy) {
            conditions.push(`(d.created_by = $${idx} OR dp.created_by = $${idx})`);
            values.push(Number(createdBy));
            idx++;
        } else {
            conditions.push("1 = 0");
        }
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const dataQuery = `
        SELECT
            d.id,
            d.judul,
            d.nomor,
            d.tahun,
            d.file_abstrak,
            d.file_dokumen,
            COALESCE(NULLIF(TRIM(pb.file_notulensi), ''), NULLIF(TRIM(dp.file_dokumen_final), ''), d.file_dokumen, '') AS file_dokumen_final,
            COALESCE(dp.file_memorandum, '') AS file_memorandum,
            COALESCE(NULLIF(dp.file_draft, ''), d.file_dokumen, '') AS file_draft,
            COALESCE(NULLIF(dp.file_naskah_akademik, ''), d.file_abstrak, '') AS file_naskah_akademik,
            d.tempat_penetapan,
            d.tanggal_penetapan,
            d.tanggal_pengundangan,
            d.tanggal_berlaku,
            d.sumber,
            COALESCE(uk.nama, NULLIF(TRIM(d.pemrakarsa), ''), dp.pemrakarsa, '') AS pemrakarsa,
            COALESCE(dp.jenis, '') AS jenis,
            d.penanggung_jawab,
            d.nomor_rancangan,
            d.urgensi,
            d.dasar_hukum,
            d.ringkasan,
            d.draft_id,
            d.dilihat,
            d.download,
            d.created_at,
            d.updated_at,
            ${MASTER_SELECT}
        FROM dokumen_hukum d
        LEFT JOIN draft_peraturan dp ON dp.id = d.draft_id
        LEFT JOIN LATERAL (
            SELECT p.file_notulensi
            FROM draft_peraturan_pembahasan p
            WHERE p.draft_id = d.draft_id
              AND p.file_notulensi IS NOT NULL
              AND TRIM(p.file_notulensi) <> ''
            ORDER BY p.id DESC
            LIMIT 1
        ) pb ON true
        LEFT JOIN unit_kerja uk ON CAST(uk.unit_kerja_id AS TEXT) = COALESCE(NULLIF(TRIM(d.pemrakarsa), ''), dp.pemrakarsa)
        ${MASTER_JOINS}
        ${whereClause}
        ORDER BY d.id DESC
        LIMIT $${idx}
        OFFSET $${idx + 1}
    `;

    const countQuery = `
        SELECT COUNT(*) AS total
        FROM dokumen_hukum d
        LEFT JOIN draft_peraturan dp ON dp.id = d.draft_id
        LEFT JOIN LATERAL (
            SELECT p.file_notulensi
            FROM draft_peraturan_pembahasan p
            WHERE p.draft_id = d.draft_id
              AND p.file_notulensi IS NOT NULL
              AND TRIM(p.file_notulensi) <> ''
            ORDER BY p.id DESC
            LIMIT 1
        ) pb ON true
        LEFT JOIN unit_kerja uk ON CAST(uk.unit_kerja_id AS TEXT) = COALESCE(NULLIF(TRIM(d.pemrakarsa), ''), dp.pemrakarsa)
        ${MASTER_JOINS}
        ${whereClause}
    `;

    const [dataResult, countResult] = await Promise.all([
        pool.query(dataQuery, [...values, size, offset]),
        pool.query(countQuery, values),
    ]);

    return {
        data: dataResult.rows,
        total: Number(countResult.rows[0].total),
    };
};

// GET BY ID
const findById = async (id) => {
    const query = `
        SELECT
            d.id,
            d.judul,
            d.nomor,
            d.tahun,
            d.file_abstrak,
            d.file_dokumen,
            COALESCE(NULLIF(TRIM(pb.file_notulensi), ''), NULLIF(TRIM(dp.file_dokumen_final), ''), d.file_dokumen, '') AS file_dokumen_final,
            COALESCE(dp.file_memorandum, '') AS file_memorandum,
            COALESCE(NULLIF(dp.file_draft, ''), d.file_dokumen, '') AS file_draft,
            COALESCE(NULLIF(dp.file_naskah_akademik, ''), d.file_abstrak, '') AS file_naskah_akademik,
            d.tempat_penetapan,
            d.tanggal_penetapan,
            d.tanggal_pengundangan,
            d.tanggal_berlaku,
            d.sumber,
            COALESCE(uk.nama, NULLIF(TRIM(d.pemrakarsa), ''), dp.pemrakarsa, '') AS pemrakarsa,
            COALESCE(dp.jenis, '') AS jenis,
            d.penanggung_jawab,
            d.nomor_rancangan,
            d.urgensi,
            d.dasar_hukum,
            d.ringkasan,
            d.draft_id,
            d.dokumen_terkait_id,
            d.catatan_status_relasi,
            d.dilihat,
            d.download,
            d.created_at,
            d.updated_at,
            ${MASTER_SELECT},
            rel.judul AS dokumen_terkait_judul,
            rel.nomor AS dokumen_terkait_nomor,
            rel.tahun AS dokumen_terkait_tahun,
            COALESCE(rel_mk.nama, '') AS dokumen_terkait_kategori,
            COALESCE(rel_mst.nama, '') AS dokumen_terkait_status
        FROM dokumen_hukum d
        LEFT JOIN draft_peraturan dp ON dp.id = d.draft_id
        LEFT JOIN LATERAL (
            SELECT p.file_notulensi
            FROM draft_peraturan_pembahasan p
            WHERE p.draft_id = d.draft_id
              AND p.file_notulensi IS NOT NULL
              AND TRIM(p.file_notulensi) <> ''
            ORDER BY p.id DESC
            LIMIT 1
        ) pb ON true
        LEFT JOIN unit_kerja uk ON CAST(uk.unit_kerja_id AS TEXT) = COALESCE(NULLIF(TRIM(d.pemrakarsa), ''), dp.pemrakarsa)
        ${MASTER_JOINS}
        LEFT JOIN dokumen_hukum rel ON d.dokumen_terkait_id = rel.id
        LEFT JOIN master_kategori_dokumen rel_mk ON rel.kategori_id = rel_mk.id
        LEFT JOIN master_status_dokumen rel_mst ON rel.status_id = rel_mst.id
        WHERE d.id = $1
          AND d.deleted_at IS NULL
        LIMIT 1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
};

// CREATE
const create = async ({
    judul,
    kategori,
    kategori_id,
    nomor,
    tahun,
    file_abstrak = null,
    file_dokumen,
    bidang,
    bidang_id,
    tipe_dokumen = null,
    tipe_dokumen_id,
    tempat_penetapan = null,
    tanggal_penetapan,
    tanggal_pengundangan,
    tanggal_berlaku,
    sumber = null,
    subject = null,
    subjek_id,
    status,
    status_id,
    dokumen_terkait_id = null,
    catatan_status_relasi = null,
}) => {
    const [
        resolvedKategoriId,
        resolvedBidangId,
        resolvedTipeId,
        resolvedSubjekId,
        resolvedStatusId,
    ] = await Promise.all([
        resolveMasterId("master_kategori_dokumen", kategori_id ?? kategori),
        resolveMasterId("master_bidang_hukum", bidang_id ?? bidang),
        resolveMasterId("master_tipe_dokumen", tipe_dokumen_id ?? tipe_dokumen),
        resolveMasterId("master_subjek_dokumen", subjek_id ?? subject),
        resolveMasterId("master_status_dokumen", status_id ?? status),
    ]);

    const query = `
    INSERT INTO dokumen_hukum (
      judul,
      kategori_id,
      nomor,
      tahun,
      file_abstrak,
      file_dokumen,
      bidang_id,
      tipe_dokumen_id,
      tempat_penetapan,
      tanggal_penetapan,
      tanggal_pengundangan,
      tanggal_berlaku,
      sumber,
      subjek_id,
      status_id,
      dokumen_terkait_id,
      catatan_status_relasi
    )
    VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9,
      $10, $11, $12, $13, $14, $15, $16, $17
    )
    RETURNING id
  `;

    const result = await pool.query(query, [
        judul,
        resolvedKategoriId,
        nomor,
        Number(tahun),
        file_abstrak || null,
        file_dokumen,
        resolvedBidangId,
        resolvedTipeId,
        tempat_penetapan || null,
        tanggal_penetapan,
        tanggal_pengundangan,
        tanggal_berlaku,
        sumber || null,
        resolvedSubjekId,
        resolvedStatusId,
        dokumen_terkait_id || null,
        catatan_status_relasi || null,
    ]);

    return findById(result.rows[0].id);
};

// UPDATE
const update = async (
    id,
    {
        judul,
        kategori,
        kategori_id,
        nomor,
        tahun,
        file_abstrak,
        file_dokumen,
        bidang,
        bidang_id,
        tipe_dokumen,
        tipe_dokumen_id,
        tempat_penetapan,
        tanggal_penetapan,
        tanggal_pengundangan,
        tanggal_berlaku,
        sumber,
        subject,
        subjek_id,
        status,
        status_id,
        dokumen_terkait_id,
        catatan_status_relasi,
    }
) => {
    const [
        resolvedKategoriId,
        resolvedBidangId,
        resolvedTipeId,
        resolvedSubjekId,
        resolvedStatusId,
    ] = await Promise.all([
        resolveMasterId("master_kategori_dokumen", kategori_id ?? kategori),
        resolveMasterId("master_bidang_hukum", bidang_id ?? bidang),
        resolveMasterId("master_tipe_dokumen", tipe_dokumen_id ?? tipe_dokumen),
        resolveMasterId("master_subjek_dokumen", subjek_id ?? subject),
        resolveMasterId("master_status_dokumen", status_id ?? status),
    ]);

    const query = `
        UPDATE dokumen_hukum
        SET
            judul = $1,
            kategori_id = $2,
            nomor = $3,
            tahun = $4,
            file_abstrak = COALESCE($5, file_abstrak),
            file_dokumen = COALESCE($6, file_dokumen),
            bidang_id = $7,
            tipe_dokumen_id = $8,
            tempat_penetapan = $9,
            tanggal_penetapan = $10,
            tanggal_pengundangan = $11,
            tanggal_berlaku = $12,
            sumber = $13,
            subjek_id = $14,
            status_id = $15,
            dokumen_terkait_id = $16,
            catatan_status_relasi = $17,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $18
          AND deleted_at IS NULL
        RETURNING id
    `;

    const result = await pool.query(query, [
        judul,
        resolvedKategoriId,
        nomor,
        tahun,
        file_abstrak || null,
        file_dokumen || null,
        resolvedBidangId,
        resolvedTipeId,
        tempat_penetapan,
        tanggal_penetapan,
        tanggal_pengundangan,
        tanggal_berlaku,
        sumber,
        resolvedSubjekId,
        resolvedStatusId,
        dokumen_terkait_id || null,
        catatan_status_relasi || null,
        id,
    ]);

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id);
};

// SOFT DELETE
const softDelete = async (id) => {
    const query = `
        UPDATE dokumen_hukum
        SET
            deleted_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
          AND deleted_at IS NULL
        RETURNING id
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
};

// INCREMENT VIEW
const incrementView = async (id) => {
    const query = `
        UPDATE dokumen_hukum
        SET dilihat = dilihat + 1
        WHERE id = $1
          AND deleted_at IS NULL
        RETURNING dilihat
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
};

// INCREMENT DOWNLOAD
const incrementDownload = async (id) => {
    const query = `
        UPDATE dokumen_hukum
        SET download = download + 1
        WHERE id = $1
          AND deleted_at IS NULL
        RETURNING download
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
};

const getSummary = async () => {
    const query = `
    SELECT
      COUNT(*) AS produk_hukum,
      COUNT(*) FILTER (WHERE mk.nama = 'Peraturan') AS peraturan,
      COUNT(*) FILTER (WHERE mk.nama = 'Perundang-Undangan') AS perundang_undangan,
      COUNT(*) FILTER (WHERE mk.nama = 'Keputusan') AS keputusan
    FROM dokumen_hukum d
    LEFT JOIN master_kategori_dokumen mk ON d.kategori_id = mk.id
    WHERE d.deleted_at IS NULL
  `;

    const result = await pool.query(query);
    return result.rows[0];
};

const getList = async () => {
    const query = `
        SELECT
            d.id,
            d.judul,
            d.nomor,
            d.tahun,
            d.file_abstrak,
            d.file_dokumen,
            d.tempat_penetapan,
            d.tanggal_penetapan,
            d.tanggal_pengundangan,
            d.tanggal_berlaku,
            d.sumber,
            d.pemrakarsa,
            d.penanggung_jawab,
            d.nomor_rancangan,
            d.urgensi,
            d.dasar_hukum,
            d.ringkasan,
            d.draft_id,
            d.dilihat,
            d.download,
            d.created_at,
            d.updated_at,
            ${MASTER_SELECT}
        FROM dokumen_hukum d
        ${MASTER_JOINS}
        WHERE d.deleted_at IS NULL
        ORDER BY d.id DESC
        LIMIT 6
    `;

    const result = await pool.query(query);
    return result.rows;
};

const findAllWeb = async ({
    search = "",
    page = 1,
    size = 10,
    kategori = "",
    tahun = "",
    bidang = "",
} = {}) => {
    page = Number(page);
    size = Number(size);

    if (!Number.isInteger(page) || page < 1) {
        page = 1;
    }

    if (!Number.isInteger(size) || size < 1) {
        size = 10;
    }

    const offset = (page - 1) * size;

    const values = [];
    const conditions = ["d.deleted_at IS NULL"];

    if (search && search.trim() !== "") {
        values.push(`%${search.trim()}%`);

        conditions.push(`
            (
                d.judul ILIKE $${values.length}
                OR mk.nama ILIKE $${values.length}
                OR d.nomor ILIKE $${values.length}
                OR mb.nama ILIKE $${values.length}
                OR mt.nama ILIKE $${values.length}
                OR msj.nama ILIKE $${values.length}
            )
        `);
    }

    if (kategori && kategori.trim() !== "") {
        if (/^\d+$/.test(kategori.trim())) {
            values.push(Number(kategori.trim()));
            conditions.push(`d.kategori_id = $${values.length}`);
        } else {
            values.push(kategori.trim());
            conditions.push(`mk.nama ILIKE $${values.length}`);
        }
    }

    if (tahun !== "" && tahun !== null && tahun !== undefined) {
        values.push(Number(tahun));
        conditions.push(`d.tahun = $${values.length}`);
    }

    if (bidang && bidang.trim() !== "") {
        if (/^\d+$/.test(bidang.trim())) {
            values.push(Number(bidang.trim()));
            conditions.push(`d.bidang_id = $${values.length}`);
        } else {
            values.push(bidang.trim());
            conditions.push(`mb.nama ILIKE $${values.length}`);
        }
    }

    const whereClause = conditions.join(" AND ");

    const dataValues = [...values];
    dataValues.push(size);
    const limitIndex = dataValues.length;

    dataValues.push(offset);
    const offsetIndex = dataValues.length;

    const dataQuery = `
        SELECT
            d.id,
            d.judul,
            d.nomor,
            d.tahun,
            d.file_abstrak,
            d.file_dokumen,
            d.tempat_penetapan,
            d.tanggal_penetapan,
            d.tanggal_pengundangan,
            d.tanggal_berlaku,
            d.sumber,
            d.pemrakarsa,
            d.penanggung_jawab,
            d.nomor_rancangan,
            d.urgensi,
            d.dasar_hukum,
            d.ringkasan,
            d.draft_id,
            d.dilihat,
            d.download,
            d.created_at,
            d.updated_at,
            ${MASTER_SELECT}
        FROM dokumen_hukum d
        ${MASTER_JOINS}
        WHERE ${whereClause}
        ORDER BY d.id DESC
        LIMIT $${limitIndex}
        OFFSET $${offsetIndex}
    `;

    const countQuery = `
        SELECT COUNT(*) AS total
        FROM dokumen_hukum d
        ${MASTER_JOINS}
        WHERE ${whereClause}
    `;

    const [dataResult, countResult] = await Promise.all([
        pool.query(dataQuery, dataValues),
        pool.query(countQuery, values),
    ]);

    const total = Number(countResult.rows[0]?.total || 0);
    const totalPages = Math.ceil(total / size);

    return {
        data: dataResult.rows,
        pagination: {
            page,
            size,
            total,
            totalPages,
        },
    };
};

const findRelated = async (id) => {
    const query = `
        SELECT 
            d.id,
            d.judul,
            d.nomor,
            d.tahun,
            d.file_abstrak,
            d.file_dokumen,
            d.tempat_penetapan,
            d.tanggal_penetapan,
            d.tanggal_berlaku,
            d.tanggal_pengundangan,
            d.sumber,
            d.dilihat,
            d.download,
            d.created_at,
            d.updated_at,
            ${MASTER_SELECT}
        FROM dokumen_hukum d
        ${MASTER_JOINS}
        WHERE d.deleted_at IS NULL
          AND d.id != $1
        ORDER BY d.id DESC
        LIMIT 3
    `;

    const result = await pool.query(query, [id]);
    return result.rows;
};

const dynamisDownload = async (dokumenId) => {
    const query = `
    UPDATE dokumen_hukum
    SET download = COALESCE(download, 0) + 1,
        updated_at = NOW()
    WHERE id = $1
    RETURNING id, download, dilihat
  `;

    const { rows } = await pool.query(query, [dokumenId]);
    return rows[0] || null;
};

const dinamisPreview = async (dokumenId) => {
    const query = `
    UPDATE dokumen_hukum
    SET dilihat = COALESCE(dilihat, 0) + 1,
        updated_at = NOW()
    WHERE id = $1
    RETURNING id, download, dilihat
  `;

    const { rows } = await pool.query(query, [dokumenId]);
    return rows[0] || null;
};

module.exports = {
    resolveMasterId,
    findAll,
    findById,
    create,
    update,
    softDelete,
    incrementView,
    incrementDownload,
    getSummary,
    getList,
    findAllWeb,
    findRelated,
    dynamisDownload,
    dinamisPreview,
};
