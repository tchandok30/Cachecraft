
const express = require("express");

const {
  getProduct,
  getStats,
  runExperiment
} = require("../controllers/cacheAside.controller");

const router = express.Router();

router.get("/products/:id", getProduct);
router.get("/stats", getStats);
router.post("/experiment", runExperiment);

module.exports = router;
