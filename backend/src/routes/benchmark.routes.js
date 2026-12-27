
const express = require("express");
const router = express.Router();

const benchmarkController = require("../controllers/benchmark.controller");
const { validateBenchmark } = require("../middleware/validate.middleware");

router.post(
  "/run",
  validateBenchmark,
  benchmarkController.runBenchmark
);

router.get(
  "/history",
  benchmarkController.getHistory
);

router.get(
  "/:id",
  benchmarkController.getExperimentById
);

module.exports = router;
