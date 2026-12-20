const pool = require("../config/database");
const { resolveMasterId } = require("./dokumenHukum.repository");

const DRAFT_MASTER_JOINS = `
    LEFT JOIN master_kategori_dokumen mk ON d.kategori_id = mk.id
    LEFT JOIN master_bidang_hukum mb ON d.bidang_id = mb.id
    LEFT JOIN master_tipe_dokumen mt ON d.tipe_dokumen_id = mt.id
    LEFT JOIN master_subjek_dokumen msj ON d.subjek_id = msj.id
    LEFT JOIN master_status_dokumen mst ON d.status_dokumen_id = mst.id
    LEFT JOIN unit_kerja uk ON CAST(uk.unit_kerja_id AS TEXT) = d.pemrakarsa
`;

const DRAFT_MASTER_SELECT = `
    d.*,
    COALESCE(uk.nama, d.pemrakarsa) AS pemrakarsa,
    d.pemrakarsa AS unit_kerja_id,
    COALESCE(mk.nama, '') AS kategori,
    COALESCE(mb.nama, '') AS bidang,
    COALESCE(mt.nama, '') AS tipe_dokumen,
    COALESCE(msj.nama, '') AS subjek,
    COALESCE(msj.nama, '') AS subject,
    COALESCE(mst.nama, 'Berlaku') AS status_dokumen
`;

let hasEnsuredColumns = false;
const ensureDraftColumns = async () => {
    if (hasEnsuredColumns) return;
    try {
        await pool.query(`
            ALTER TABLE draft_peraturan 
            ADD COLUMN IF NOT EXISTS tempat_penetapan VARCHAR(255),
            ADD COLUMN IF NOT EXISTS tanggal_penetapan DATE,
            ADD COLUMN IF NOT EXISTS tanggal_pengundangan DATE,
            ADD COLUMN IF NOT EXISTS tanggal_berlaku DATE,
            ADD COLUMN IF NOT EXISTS sumber TEXT,
            ADD COLUMN IF NOT EXISTS urgensi TEXT,
            ADD COLUMN IF NOT EXISTS dasar_hukum TEXT,
            ADD COLUMN IF NOT EXISTS catatan_verifikasi TEXT,
            ADD COLUMN IF NOT EXISTS status_penunjukan_pejabat VARCHAR(100),
            ADD COLUMN IF NOT EXISTS riwayat_penolakan_persetujuan JSONB;

            CREATE TABLE IF NOT EXISTS draft_peraturan_pembahasan (
                id SERIAL PRIMARY KEY,
                draft_id INT NOT NULL,
                judul_rapat VARCHAR(255) NOT NULL,
                tanggal_rapat TIMESTAMP NOT NULL,
                lokasi VARCHAR(255),
                keterangan TEXT,
                file_notulensi VARCHAR(255),
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            );

            ALTER TABLE draft_peraturan_pembahasan 
            ADD COLUMN IF NOT EXISTS lokasi VARCHAR(255);
        `);
        hasEnsuredColumns = true;
    } catch (e) {
        // Abaikan jika sudah ada atau tabel tidak mengizinkan
    }
};

const findAll = async ({ search = "", page = 1, size = 10, tahapan = "", status = "", role = "", userId = null }) => {
    await ensureDraftColumns();
    const offset = (page - 1) * size;
    let conditions = ["d.deleted_at IS NULL"];
    let values = [];
    let idx = 1;

    // Sembunyikan draft dengan status Ditetapkan dan Selesai (sudah terbit ke dokumen hukum)
    conditions.push(`d.status NOT IN ('Ditetapkan', 'Selesai')`);

    // Jika role adalah admin / verifikator, sembunyikan status: Draft, Revisi
    if (role === "admin") {
        conditions.push(`d.status NOT IN ('Draft', 'Revisi')`);
    }

    // Jika role adalah pengguna (Unit Kerja), pengajuan bersifat private per user
    if (role === "pengguna" && userId) {
        conditions.push(`d.created_by = $${idx}`);
        values.push(userId);
        idx++;
    }

    if (search) {
        conditions.push(`(d.judul ILIKE $${idx} OR d.nomor_rancangan ILIKE $${idx} OR d.pemrakarsa ILIKE $${idx} OR mk.nama ILIKE $${idx} OR mb.nama ILIKE $${idx})`);
        values.push(`%${search}%`);
        idx++;
    }

    if (tahapan) {
        conditions.push(`d.tahapan = $${idx}`);
        values.push(tahapan);
        idx++;
    }

    if (status) {
        conditions.push(`d.status = $${idx}`);
        values.push(status);
        idx++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countQuery = `SELECT COUNT(*) FROM draft_peraturan d ${DRAFT_MASTER_JOINS} ${whereClause}`;
    const countRes = await pool.query(countQuery, values);
    const totalItems = parseInt(countRes.rows[0].count, 10);

    const dataQuery = `
        SELECT ${DRAFT_MASTER_SELECT}
        FROM draft_peraturan d
        ${DRAFT_MASTER_JOINS}
        ${whereClause}
        ORDER BY d.created_at DESC
        LIMIT $${idx} OFFSET $${idx + 1}
    `;
    const dataRes = await pool.query(dataQuery, [...values, size, offset]);

    return {
        data: dataRes.rows,
        totalItems,
        totalPages: Math.ceil(totalItems / size),
        currentPage: Number(page),
    };
};

const findById = async (id) => {
    await ensureDraftColumns();
    const draftQuery = `
        SELECT ${DRAFT_MASTER_SELECT}
        FROM draft_peraturan d
        ${DRAFT_MASTER_JOINS}
        WHERE d.id = $1 AND d.deleted_at IS NULL
    `;
    const draftRes = await pool.query(draftQuery, [id]);
    if (!draftRes.rows[0]) return null;
    const draft = draftRes.rows[0];

    const pembahasanQuery = `SELECT * FROM draft_peraturan_pembahasan WHERE draft_id = $1 ORDER BY created_at ASC`;
    const pembahasanRes = await pool.query(pembahasanQuery, [id]);

    const persetujuanQuery = `
        SELECT
            p.*,
            COALESCE(u.nama, '') AS nama_pejabat,
            COALESCE(u.role, 'Admin') AS jabatan
        FROM draft_peraturan_persetujuan p
        LEFT JOIN users u ON p.user_id = u.id
        WHERE p.draft_id = $1
        ORDER BY p.id ASC
    `;
    let persetujuanRes = await pool.query(persetujuanQuery, [id]);

    // Auto-tujukan ke semua user ber-role 'admin' saat masuk Tahap Persetujuan jika belum ada daftar persetujuan
    if (draft.tahapan === "Persetujuan" && persetujuanRes.rows.length === 0) {
        const adminUsers = await pool.query(
            `SELECT id FROM users WHERE LOWER(role) = 'admin' ORDER BY id ASC`
        );
        if (adminUsers.rows.length > 0) {
            for (const adm of adminUsers.rows) {
                await pool.query(
                    `INSERT INTO draft_peraturan_persetujuan (draft_id, user_id, status, created_at, updated_at)
                     VALUES ($1, $2, 'Menunggu', NOW(), NOW())`,
                    [id, adm.id]
                );
            }
            await pool.query(
                `UPDATE draft_peraturan SET status_penunjukan_pejabat = 'Disimpan', updated_at = NOW() WHERE id = $1`,
                [id]
            );
            draft.status_penunjukan_pejabat = "Disimpan";
            persetujuanRes = await pool.query(persetujuanQuery, [id]);
        }
    }

    return {
        ...draft,
        pembahasan_list: pembahasanRes.rows,
        persetujuan_list: persetujuanRes.rows,
    };
};

const createDraft = async (data) => {
    await ensureDraftColumns();
    const {
        judul,
        kategori,
        jenis,
        bidang,
        tipe_dokumen,
        status_dokumen,
        tempat_penetapan,
        tanggal_penetapan,
        tanggal_pengundangan,
        tanggal_berlaku,
        subject,
        sumber,
        urgensi,
        dasar_hukum,
        nomor_rancangan,
        tahun,
        pemrakarsa,
        penanggung_jawab,
        tanggal_pengajuan,
        target_penetapan,
        ringkasan,
        catatan_revisi,
        file_draft,
        file_naskah_akademik,
        file_memorandum,
        created_by,
    } = data;

    const [
        resolvedKategoriId,
        resolvedBidangId,
        resolvedTipeId,
        resolvedStatusDokId,
        resolvedSubjekId,
    ] = await Promise.all([
        resolveMasterId("master_kategori_dokumen", data.kategori_id ?? kategori ?? "Peraturan"),
        resolveMasterId("master_bidang_hukum", data.bidang_id ?? bidang ?? null),
        resolveMasterId("master_tipe_dokumen", data.tipe_dokumen_id ?? tipe_dokumen ?? null),
        resolveMasterId("master_status_dokumen", data.status_dokumen_id ?? status_dokumen ?? "Berlaku"),
        resolveMasterId("master_subjek_dokumen", data.subjek_id ?? subject ?? data.subjek ?? null),
    ]);

    const query = `
        INSERT INTO draft_peraturan (
            judul, kategori_id, jenis, bidang_id, tipe_dokumen_id, status_dokumen_id, tempat_penetapan,
            tanggal_penetapan, tanggal_pengundangan, tanggal_berlaku,
            subjek_id, sumber, urgensi, dasar_hukum, nomor_rancangan, tahun,
            pemrakarsa, penanggung_jawab, tahapan, status,
            tanggal_pengajuan, target_penetapan, ringkasan,
            catatan_revisi, file_draft, file_naskah_akademik, file_memorandum, created_by,
            dilihat, download, created_at, updated_at
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7,
            $8, $9, $10,
            $11, $12, $13, $14, $15, $16,
            $17, $18, 'Pengajuan', 'Draft',
            $19, $20, $21,
            $22, $23, $24, $25, $26,
            0, 0, NOW(), NOW()
        ) RETURNING id;
    `;

    const values = [
        judul,
        resolvedKategoriId,
        jenis || null,
        resolvedBidangId,
        resolvedTipeId,
        resolvedStatusDokId,
        tempat_penetapan || null,
        tanggal_penetapan || null,
        tanggal_pengundangan || null,
        tanggal_berlaku || null,
        resolvedSubjekId,
        sumber || null,
        urgensi || null,
        dasar_hukum || null,
        nomor_rancangan || null,
        tahun ? parseInt(tahun, 10) : new Date().getFullYear(),
        pemrakarsa || null,
        penanggung_jawab || null,
        tanggal_pengajuan || tanggal_pengundangan || new Date(),
        target_penetapan || tanggal_berlaku || tanggal_penetapan || null,
        ringkasan || null,
        catatan_revisi || null,
        file_draft || null,
        file_naskah_akademik || null,
        file_memorandum || null,
        created_by || null,
    ];

    const res = await pool.query(query, values);
    return findById(res.rows[0].id);
};

const updateDraft = async (id, data) => {
    await ensureDraftColumns();
    const {
        judul,
        kategori,
        jenis,
        bidang,
        tipe_dokumen,
        status_dokumen,
        tempat_penetapan,
        tanggal_penetapan,
        tanggal_pengundangan,
        tanggal_berlaku,
        subject,
        sumber,
        urgensi,
        dasar_hukum,
        nomor_rancangan,
        tahun,
        pemrakarsa,
        penanggung_jawab,
        tanggal_pengajuan,
        target_penetapan,
        ringkasan,
        status,
        tahapan,
        file_draft,
        file_naskah_akademik,
        file_memorandum,
        created_by,
    } = data;

    const [
        resolvedKategoriId,
        resolvedBidangId,
        resolvedTipeId,
        resolvedStatusDokId,
        resolvedSubjekId,
    ] = await Promise.all([
        resolveMasterId("master_kategori_dokumen", data.kategori_id ?? kategori ?? null),
        resolveMasterId("master_bidang_hukum", data.bidang_id ?? bidang ?? null),
        resolveMasterId("master_tipe_dokumen", data.tipe_dokumen_id ?? tipe_dokumen ?? null),
        resolveMasterId("master_status_dokumen", data.status_dokumen_id ?? status_dokumen ?? null),
        resolveMasterId("master_subjek_dokumen", data.subjek_id ?? subject ?? data.subjek ?? null),
    ]);

    const query = `
        UPDATE draft_peraturan
        SET
            judul = COALESCE($2, judul),
            kategori_id = COALESCE($3, kategori_id),
            jenis = COALESCE($4, jenis),
            bidang_id = COALESCE($5, bidang_id),
            tipe_dokumen_id = COALESCE($6, tipe_dokumen_id),
            status_dokumen_id = COALESCE($7, status_dokumen_id),
            tempat_penetapan = COALESCE($8, tempat_penetapan),
            tanggal_penetapan = COALESCE($9, tanggal_penetapan),
            tanggal_pengundangan = COALESCE($10, tanggal_pengundangan),
            tanggal_berlaku = COALESCE($11, tanggal_berlaku),
            subjek_id = COALESCE($12, subjek_id),
            sumber = COALESCE($13, sumber),
            urgensi = COALESCE($14, urgensi),
            dasar_hukum = COALESCE($15, dasar_hukum),
            nomor_rancangan = COALESCE($16, nomor_rancangan),
            tahun = COALESCE($17, tahun),
            pemrakarsa = COALESCE($18, pemrakarsa),
            penanggung_jawab = COALESCE($19, penanggung_jawab),
            tanggal_pengajuan = COALESCE($20, tanggal_pengajuan),
            target_penetapan = COALESCE($21, target_penetapan),
            ringkasan = COALESCE($22, ringkasan),
            status = COALESCE($23, status),
            tahapan = COALESCE($24, tahapan),
            file_draft = COALESCE($25, file_draft),
            file_naskah_akademik = COALESCE($26, file_naskah_akademik),
            file_memorandum = COALESCE($27, file_memorandum),
            updated_at = NOW()
        WHERE id = $1 AND deleted_at IS NULL
        RETURNING id;
    `;

    const values = [
        id,
        judul || null,
        resolvedKategoriId,
        jenis || null,
        resolvedBidangId,
        resolvedTipeId,
        resolvedStatusDokId,
        tempat_penetapan || null,
        tanggal_penetapan || null,
        tanggal_pengundangan || null,
        tanggal_berlaku || null,
        resolvedSubjekId,
        sumber || null,
        urgensi || null,
        dasar_hukum || null,
        nomor_rancangan || null,
        tahun ? parseInt(tahun, 10) : null,
        pemrakarsa || null,
        penanggung_jawab || null,
        tanggal_pengajuan || tanggal_pengundangan || null,
        target_penetapan || tanggal_berlaku || tanggal_penetapan || null,
        ringkasan || null,
        status || null,
        tahapan || null,
        file_draft || null,
        file_naskah_akademik || null,
        file_memorandum || null,
        created_by || null,
    ];

    const res = await pool.query(query, values);
    if (!res.rows[0]) return null;
    return findById(res.rows[0].id);
};

const updateTahapan = async (id, tahapan, status, catatan_verifikasi = null, status_penunjukan_pejabat = undefined) => {
    await ensureDraftColumns();

    // Jika beralih maju dari Harmonisasi ke Tahap Persetujuan (misalnya setelah perbaikan revisi selesai),
    // reset/bersihkan data checklist persetujuan sebelumnya agar memulai persetujuan baru dari awal yang bersih (status Menunggu, catatan/file lampiran kosong).
    if (tahapan === "Persetujuan" && status_penunjukan_pejabat === undefined) {
        await pool.query(
            `DELETE FROM draft_peraturan_persetujuan WHERE draft_id = $1`,
            [id]
        );
        // Reset status penunjukan pejabat ke 'Draft' dan status harmonisasi menjadi 'Harmonisasi Selesai'
        status_penunjukan_pejabat = 'Draft';
    }

    const query = `
        UPDATE draft_peraturan
        SET tahapan = COALESCE($2, tahapan),
            status = COALESCE($3, status),
            catatan_verifikasi = COALESCE($4, catatan_verifikasi),
            status_penunjukan_pejabat = COALESCE($5, status_penunjukan_pejabat),
            updated_at = NOW()
        WHERE id = $1
        RETURNING *;
    `;
    const res = await pool.query(query, [
        id,
        tahapan || null,
        status || null,
        catatan_verifikasi,
        status_penunjukan_pejabat !== undefined ? status_penunjukan_pejabat : null,
    ]);
    return res.rows[0];
};

// Tahap 2: Pembahasan
const addPembahasan = async (draftId, data) => {
    await ensureDraftColumns();
    const { judul_rapat, tanggal_rapat, lokasi, file_notulensi, keterangan } = data;
    const query = `
        INSERT INTO draft_peraturan_pembahasan (
            draft_id, judul_rapat, tanggal_rapat, lokasi, file_notulensi, keterangan, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING *;
    `;
    const res = await pool.query(query, [
        draftId,
        judul_rapat,
        tanggal_rapat || new Date(),
        lokasi || null,
        file_notulensi || null,
        keterangan || null,
    ]);

    // Pertahankan tahapan saat ini (Step 4: Harmonisasi) agar tidak kembali ke Step 3
    await pool.query(`UPDATE draft_peraturan SET updated_at = NOW() WHERE id = $1`, [draftId]);

    return res.rows[0];
};

const removePembahasan = async (id) => {
    const query = `DELETE FROM draft_peraturan_pembahasan WHERE id = $1 RETURNING *`;
    const res = await pool.query(query, [id]);
    return res.rows[0];
};

// Tahap 3: Harmonisasi
const updateHarmonisasi = async (draftId, data) => {
    const {
        status_harmonisasi,
        catatan_harmonisasi,
        file_harmonisasi,
        chat_history,
        conflict_findings,
        warning_alert,
    } = data;
    const query = `
        UPDATE draft_peraturan
        SET tahapan = 'Harmonisasi',
            status = 'Harmonisasi',
            status_harmonisasi = $2,
            catatan_harmonisasi = $3,
            file_harmonisasi = COALESCE($4, file_harmonisasi),
            harmonisasi_chat_history = COALESCE($5::jsonb, harmonisasi_chat_history),
            harmonisasi_conflict_findings = $6::jsonb,
            harmonisasi_warning_alert = $7,
            tanggal_harmonisasi = NOW(),
            updated_at = NOW()
        WHERE id = $1
        RETURNING *;
    `;
    const res = await pool.query(query, [
        draftId,
        status_harmonisasi || "Harmonisasi Selesai",
        catatan_harmonisasi || null,
        file_harmonisasi || null,
        chat_history ? JSON.stringify(chat_history) : null,
        conflict_findings !== undefined ? JSON.stringify(conflict_findings) : null,
        warning_alert !== undefined ? warning_alert : null,
    ]);
    return res.rows[0];
};

// Tahap 4: Persetujuan
const addPersetujuanPejabat = async (draftId, data) => {
    const { user_id } = data;
    const query = `
        INSERT INTO draft_peraturan_persetujuan (
            draft_id, user_id, status, created_at, updated_at
        ) VALUES ($1, $2, 'Menunggu', NOW(), NOW())
        RETURNING id;
    `;
    const res = await pool.query(query, [draftId, user_id ? Number(user_id) : null]);
    await pool.query(`UPDATE draft_peraturan SET tahapan = 'Persetujuan', status = 'Persetujuan', updated_at = NOW() WHERE id = $1`, [draftId]);

    const joined = await pool.query(
        `SELECT p.*, COALESCE(u.nama, '') AS nama_pejabat, COALESCE(u.role, 'Admin') AS jabatan
         FROM draft_peraturan_persetujuan p
         LEFT JOIN users u ON p.user_id = u.id
         WHERE p.id = $1`,
        [res.rows[0].id]
    );
    return joined.rows[0];
};

const updatePersetujuanStatus = async (persetujuanId, data) => {
    const { status, catatan, file_lampiran } = data;
    const query = `
        UPDATE draft_peraturan_persetujuan
        SET status = $2,
            catatan = $3,
            file_lampiran = COALESCE($4, file_lampiran),
            tanggal_persetujuan = NOW(),
            updated_at = NOW()
        WHERE id = $1
        RETURNING id;
    `;
    const res = await pool.query(query, [persetujuanId, status, catatan || null, file_lampiran || null]);
    if (!res.rows[0]) return null;

    const joined = await pool.query(
        `SELECT p.*, COALESCE(u.nama, '') AS nama_pejabat, COALESCE(u.role, 'Admin') AS jabatan
         FROM draft_peraturan_persetujuan p
         LEFT JOIN users u ON p.user_id = u.id
         WHERE p.id = $1`,
        [res.rows[0].id]
    );
    const updatedItem = joined.rows[0];

    // JIKA STATUS DITOLAK: Kembalikan draft peraturan ke Tahap Harmonisasi
    // Simpan snapshot data penolakan (pejabat, catatan, file_lampiran) ke kolom riwayat_penolakan_persetujuan
    if (status === "Ditolak" && updatedItem && updatedItem.draft_id) {
        const snapshotPenolakan = {
            id: updatedItem.id,
            nama_pejabat: updatedItem.nama_pejabat || 'Pejabat',
            jabatan: updatedItem.jabatan || 'Pejabat Penyetuju',
            status: 'Ditolak',
            catatan: catatan || null,
            file_lampiran: updatedItem.file_lampiran || file_lampiran || null,
            tanggal_persetujuan: new Date().toISOString(),
        };

        await pool.query(
            `UPDATE draft_peraturan 
             SET tahapan = 'Persetujuan', 
                 status = 'Ditolak',
                 riwayat_penolakan_persetujuan = $2::jsonb,
                 catatan_verifikasi = $3::text,
                 updated_at = NOW() 
             WHERE id = $1`,
            [
                updatedItem.draft_id,
                JSON.stringify(snapshotPenolakan),
                catatan || 'Dokumen draf peraturan ditolak pada Tahap Persetujuan Admin.'
            ]
        );
    }

    return updatedItem;
};

const removePersetujuan = async (id) => {
    const query = `DELETE FROM draft_peraturan_persetujuan WHERE id = $1 RETURNING *`;
    const res = await pool.query(query, [id]);
    return res.rows[0];
};

// Tahap 5: Penetapan & Publikasi ke Dokumen Hukum
const penetapanDanPublikasi = async (draftId, data) => {
    const {
        nomor_penetapan,
        tanggal_penetapan,
        tanggal_pengundangan,
        tanggal_berlaku,
        sumber,
        subject,
        status_dokumen,
        tempat_penetapan,
        file_dokumen_final,
        kategori,
        bidang,
        tipe_dokumen,
    } = data;

    // Ambil data draft
    const draftRes = await pool.query(`SELECT * FROM draft_peraturan WHERE id = $1`, [draftId]);
    const draft = draftRes.rows[0];
    if (!draft) throw new Error("Draft peraturan tidak ditemukan");

    const finalDoc = file_dokumen_final || draft.file_draft;

    const [
        resolvedKategoriId,
        resolvedBidangId,
        resolvedTipeId,
        resolvedSubjekId,
        resolvedStatusId,
    ] = await Promise.all([
        resolveMasterId("master_kategori_dokumen", kategori || draft.kategori_id || "Peraturan"),
        resolveMasterId("master_bidang_hukum", bidang || draft.bidang_id || "Hukum"),
        resolveMasterId("master_tipe_dokumen", tipe_dokumen || draft.tipe_dokumen_id || "Peraturan"),
        resolveMasterId("master_subjek_dokumen", subject || draft.subjek_id || null),
        resolveMasterId("master_status_dokumen", status_dokumen || "Berlaku"),
    ]);

    // Masukkan ke dokumen_hukum agar langsung terpublikasi di Dokumen Hukum Internal
    const docQuery = `
        INSERT INTO dokumen_hukum (
            judul, kategori_id, nomor, tahun, bidang_id, tipe_dokumen_id,
            tempat_penetapan, tanggal_penetapan, tanggal_pengundangan, tanggal_berlaku,
            file_dokumen, file_abstrak, status_id, dilihat, download,
            pemrakarsa, penanggung_jawab, nomor_rancangan, urgensi, dasar_hukum,
            ringkasan, sumber, subjek_id, draft_id,
            created_at, updated_at
        ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10,
            $11, $12, $13, 0, 0,
            $14, $15, $16, $17, $18,
            $19, $20, $21, $22,
            NOW(), NOW()
        ) RETURNING id;
    `;

    const docValues = [
        draft.judul,
        resolvedKategoriId,
        nomor_penetapan || draft.nomor_rancangan || "1",
        draft.tahun || new Date().getFullYear(),
        resolvedBidangId,
        resolvedTipeId,
        tempat_penetapan || draft.tempat_penetapan || "Jakarta",
        tanggal_penetapan || draft.tanggal_penetapan || new Date(),
        tanggal_pengundangan || draft.tanggal_pengundangan || tanggal_penetapan || new Date(),
        tanggal_berlaku || draft.tanggal_berlaku || tanggal_penetapan || new Date(),
        finalDoc,
        draft.file_naskah_akademik || null,
        resolvedStatusId,
        draft.pemrakarsa || null,
        draft.penanggung_jawab || null,
        draft.nomor_rancangan || null,
        draft.urgensi || null,
        draft.dasar_hukum || null,
        draft.ringkasan || null,
        sumber || draft.sumber || null,
        resolvedSubjekId,
        draftId,
    ];

    const insertedDoc = await pool.query(docQuery, docValues);
    const newDocId = insertedDoc.rows[0].id;

    // Update draft_peraturan status menjadi Penetapan dan status Selesai/Ditetapkan
    const updateDraftQuery = `
        UPDATE draft_peraturan
        SET tahapan = 'Penetapan',
            status = 'Ditetapkan',
            nomor_penetapan = $2,
            tanggal_penetapan = $3,
            file_dokumen_final = $4,
            id_dokumen_hukum_terbit = $5,
            kategori_id = COALESCE($6, kategori_id),
            updated_at = NOW()
        WHERE id = $1
        RETURNING *;
    `;

    const updateRes = await pool.query(updateDraftQuery, [
        draftId,
        nomor_penetapan,
        tanggal_penetapan || new Date(),
        finalDoc,
        newDocId,
        resolvedKategoriId,
    ]);

    return {
        draft: updateRes.rows[0],
        id_dokumen_hukum: newDocId,
    };
};

const softDeleteDraft = async (id) => {
    const query = `UPDATE draft_peraturan SET deleted_at = NOW() WHERE id = $1 RETURNING *`;
    const res = await pool.query(query, [id]);
    return res.rows[0];
};

const getOptions = async ({ type = "", query = "" } = {}) => {
    // Default fallback lists from GlobalConstanta
    const defaults = {
        kategori: [
            "Peraturan",
            "Keputusan",
            "Instruksi",
            "Perundang-Undangan",
            "Monografi Hukum",
            "Artikel / Majalah Hukum",
            "Putusan / Yurisprudensi",
            "Rancangan Peraturan",
            "Surat Edaran",
        ],
        tipe_dokumen: [
            "Undang-Undang",
            "Peraturan Pemerintah",
            "Peraturan Presiden",
            "Peraturan Kepala BIN",
            "Keputusan Kepala BIN",
            "Instruksi Kepala BIN",
            "Surat Edaran Kepala BIN",
            "Peraturan Lembaga",
            "Standar Operasional Prosedur",
        ],
        bidang: [
            "Hukum Tata Negara",
            "Hukum Administrasi Negara",
            "Hukum Pidana",
            "Hukum Acara Pidana",
            "Hukum Perdata",
            "Hukum Internasional",
            "Hukum Siber & Sandi",
            "Intelijen Strategis",
            "Keamanan Nasional",
            "Hukum Umum",
        ],
        subject: [
            "Penyelenggaraan Intelijen Negara",
            "Intelijen Negara",
            "Keamanan Informasi & Sandi",
            "Tata Kelola Organisasi & SDM",
            "Operasi Intelijen & Kontra Intelijen",
            "Pengawasan & Akuntabilitas",
            "Kerjasama Antar Lembaga",
            "Sistem Informasi & Teknologi Intelijen",
            "Peraturan Internal & Disiplin Pegawai",
        ],
        status: [
            "Berlaku",
            "Tidak Berlaku",
            "Dicabut",
            "Diubah",
        ],
        tahun: Array.from({ length: 2080 - 1970 + 1 }, (_, i) => String(2080 - i)),
    };

    const searchStr = (query || "").toLowerCase().trim();

    const MASTER_TABLE_MAP = {
        kategori: "master_kategori_dokumen",
        bidang: "master_bidang_hukum",
        tipe_dokumen: "master_tipe_dokumen",
        subjek: "master_subjek_dokumen",
        status: "master_status_dokumen",
    };

    // Helper to query distinct values from master tables (or database)
    const fetchDbDistinct = async (column) => {
        try {
            const masterTable = MASTER_TABLE_MAP[column];
            if (masterTable) {
                const res = await pool.query(`SELECT nama AS val FROM ${masterTable} ORDER BY id ASC`);
                return res.rows.map((r) => r.val);
            }
            const sql = `
                SELECT DISTINCT TRIM(${column}) as val 
                FROM dokumen_hukum 
                WHERE ${column} IS NOT NULL AND TRIM(${column}) <> '' AND deleted_at IS NULL
                ORDER BY val ASC
            `;
            const res = await pool.query(sql);
            return res.rows.map((r) => r.val);
        } catch (e) {
            return [];
        }
    };

    const buildList = async (colName, defaultList) => {
        const fromDb = await fetchDbDistinct(colName);
        const combined = Array.from(new Set([...fromDb, ...defaultList]));
        const filtered = searchStr
            ? combined.filter((item) => item.toLowerCase().includes(searchStr))
            : combined;
        return filtered.map((item) => ({
            value: item,
            label: item,
        }));
    };

    if (type) {
        const t = type.toLowerCase().trim();
        if (t === "admin" || t === "users" || t === "pejabat") {
            try {
                let userQuery = `
                    SELECT id, nama, role 
                    FROM users 
                    WHERE deleted_at IS NULL 
                      AND LOWER(role) = 'admin'
                `;
                const queryParams = [];
                if (searchStr) {
                    userQuery += ` AND LOWER(nama) LIKE $1`;
                    queryParams.push(`%${searchStr}%`);
                }
                userQuery += ` ORDER BY nama ASC`;
                const usersRes = await pool.query(userQuery, queryParams);
                return usersRes.rows.map((u) => ({
                    value: String(u.id),
                    label: u.nama,
                }));
            } catch (err) {
                return [];
            }
        }
        if (t === "kategori") return await buildList("kategori", defaults.kategori);
        if (t === "tipe_dokumen") return await buildList("tipe_dokumen", defaults.tipe_dokumen);
        if (t === "bidang") return await buildList("bidang", defaults.bidang);
        if (t === "subject" || t === "subjek") return await buildList("subjek", defaults.subject);
        if (t === "status") {
            const list = searchStr
                ? defaults.status.filter((s) => s.toLowerCase().includes(searchStr))
                : defaults.status;
            return list.map((s) => ({ value: s, label: s }));
        }
        if (t === "dokumen" || t === "dokumen_hukum" || t === "peraturan") {
            try {
                let docSql = `
                    SELECT id, nomor, tahun, judul, kategori, status
                    FROM dokumen_hukum
                    WHERE deleted_at IS NULL
                `;
                const queryParams = [];
                if (searchStr) {
                    docSql += ` AND (LOWER(judul) LIKE $1 OR LOWER(nomor) LIKE $1 OR CAST(tahun AS TEXT) LIKE $1)`;
                    queryParams.push(`%${searchStr}%`);
                }
                docSql += ` ORDER BY id DESC LIMIT 20`;
                const docRes = await pool.query(docSql, queryParams);
                return docRes.rows.map((d) => ({
                    value: String(d.id),
                    label: `${d.nomor ? `Nomor ${d.nomor} ` : ""}${d.tahun ? `Tahun ${d.tahun} ` : ""}- ${d.judul}`,
                    subLabel: `${d.kategori || "Peraturan"} (${d.status || "Berlaku"})`,
                }));
            } catch (err) {
                return [];
            }
        }
        if (t === "tahun") {
            const fromDbYears = await fetchDbDistinct("tahun");
            const combinedYears = Array.from(new Set([...fromDbYears.map(String), ...defaults.tahun]));
            combinedYears.sort((a, b) => Number(b) - Number(a));
            const filteredYears = searchStr
                ? combinedYears.filter((y) => y.includes(searchStr))
                : combinedYears;
            return filteredYears.map((y) => ({ value: y, label: y }));
        }
    }

    // Return all categories bundle
    const [kategori, tipe_dokumen, bidang, subject, adminUsersRes] = await Promise.all([
        buildList("kategori", defaults.kategori),
        buildList("tipe_dokumen", defaults.tipe_dokumen),
        buildList("bidang", defaults.bidang),
        buildList("subjek", defaults.subject),
        pool.query(`
            SELECT id, nama, role 
            FROM users 
            WHERE deleted_at IS NULL 
              AND LOWER(role) = 'admin'
            ORDER BY nama ASC
        `).catch(() => ({ rows: [] })),
    ]);

    const admin = (adminUsersRes.rows || []).map((u) => ({
        value: String(u.id),
        label: u.nama,
    }));

    const status = defaults.status.map((s) => ({ value: s, label: s }));
    const tahun = defaults.tahun.map((y) => ({ value: y, label: y }));

    return {
        kategori,
        tipe_dokumen,
        bidang,
        subject,
        status,
        tahun,
        admin,
    };
};

module.exports = {
    getOptions,
    findAll,
    findById,
    createDraft,
    updateDraft,
    updateTahapan,
    addPembahasan,
    removePembahasan,
    updateHarmonisasi,
    addPersetujuanPejabat,
    updatePersetujuanStatus,
    removePersetujuan,
    penetapanDanPublikasi,
    softDeleteDraft,
};

