const express = require("express");
const router = express.Router();
const controller = require("../controllers/unitKerja.controller");

router.get("/", controller.getUnitKerja);
router.post("/", controller.createUnitKerja);
router.put("/:id", controller.updateUnitKerja);
router.delete("/:id", controller.deleteUnitKerja);

module.exports = router;
