const express = require("express");
const router = express.Router();
const pengajuanController = require("../controllers/pengajuanPeraturan.controller");
const upload = require("../middleware/pengajuanPeraturanUpload");
const { requireRole } = require("../middleware/rbacMiddleware");

router.get("/options", pengajuanController.getOptions);
router.get("/", pengajuanController.getAll);
router.get("/:id", pengajuanController.getById);
router.get("/:id/download-file/:type", pengajuanController.downloadFilePengajuan);
router.get("/:id/extract-draft-text", pengajuanController.extractDraftPdfText);
router.get("/:id/pembahasan", pengajuanController.getPembahasanList);

// Tahap 1: Pengajuan Baru (Khusus role pengguna saja)
router.post(
    "/",
    requireRole("pengguna"),
    upload.fields([
        { name: "file_draft", maxCount: 1 },
        { name: "file_dokumen", maxCount: 1 },
        { name: "file_naskah_akademik", maxCount: 1 },
        { name: "file_abstrak", maxCount: 1 },
        { name: "file_memorandum", maxCount: 1 },
    ]),
    pengajuanController.create
);

// Update Pengajuan Peraturan (Khusus role pengguna saja)
router.put(
    "/:id",
    requireRole("pengguna"),
    upload.fields([
        { name: "file_draft", maxCount: 1 },
        { name: "file_dokumen", maxCount: 1 },
        { name: "file_naskah_akademik", maxCount: 1 },
        { name: "file_abstrak", maxCount: 1 },
        { name: "file_memorandum", maxCount: 1 },
    ]),
    pengajuanController.update
);

// Update tahapan langsung jika dibutuhkan
router.put("/:id/tahapan", pengajuanController.updateTahapan);

// Tahap 3: Pembahasan (upload hasil rapat - Khusus role admin)
router.post(
    "/:id/pembahasan",
    requireRole("admin", "pengguna"),
    upload.fields([
        { name: "file_notulensi", maxCount: 1 },
        { name: "file_dokumentasi", maxCount: 10 },
    ]),
    pengajuanController.addPembahasan
);
router.put(
    "/:id/pembahasan/:pembahasanId/dokumen",
    requireRole("admin", "pengguna"),
    upload.fields([
        { name: "file_notulensi", maxCount: 1 },
        { name: "file_dokumentasi", maxCount: 10 },
    ]),
    pengajuanController.uploadPembahasanDokumen
);
router.delete("/pembahasan/:pembahasanId", requireRole("admin", "pengguna"), pengajuanController.deletePembahasan);
router.get("/pembahasan/:pembahasanId/extract-text", pengajuanController.extractPembahasanText);

// Tahap 4: Pembahasan & Harmonisasi (Admin & Pengguna)
router.post(
    "/:id/harmonisasi",
    requireRole("admin", "pengguna"),
    upload.single("file_harmonisasi"),
    pengajuanController.submitHarmonisasi
);

// Tahap 4: Persetujuan (multi-person approval checklist)
router.post("/:id/persetujuan", pengajuanController.addPersetujuan);
router.put(
    "/persetujuan/:persetujuanId",
    upload.single("file_lampiran"),
    pengajuanController.updatePersetujuanStatus
);
router.delete("/persetujuan/:persetujuanId", pengajuanController.deletePersetujuan);

// Tahap 5: Penetapan & Publikasi ke dokumen_hukum internal
router.post(
    "/:id/penetapan",
    upload.single("file_dokumen_final"),
    pengajuanController.tetapkanDanPublikasikan
);

// Soft delete (Khusus role pengguna saja)
router.delete("/:id", requireRole("pengguna"), pengajuanController.remove);

module.exports = router;

