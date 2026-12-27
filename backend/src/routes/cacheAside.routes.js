const express = require("express");
const {
  getProduct,
  getStats
} = require("../controllers/cacheAside.controller.js");

const router = express.Router();

router.get("/products/:id", getProduct);
router.get("/stats", getStats);

module.exports = router;