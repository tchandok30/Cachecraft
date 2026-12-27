const express = require("express");
const router = express.Router();

const cacheController = require("../controllers/cache.controller");
const { validateSimulation } = require("../middleware/validate.middleware");

router.post(
  "/simulate",
  validateSimulation,
  cacheController.simulateCache
);

module.exports = router;