
const express = require("express");
const cors = require("cors");

const app = express();

const cacheRoutes = require("./routes/cache.routes");
const { errorHandler } = require("./middleware/error.middleware");
const benchmarkRoutes = require("./routes/benchmark.routes");
const pool = require("./config/database");
const cacheAsideRoutes = require("./routes/cacheAside.routes");

// Allow requests from the deployed frontend
app.use(cors({
  origin: [
    "https://cachecraft-jet.vercel.app"
  ],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

app.use("/api/benchmarks", benchmarkRoutes);
app.use("/api/cache-aside", cacheAsideRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "running",
    project: "CacheCraft"
  });
});

app.get("/api/health/db", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.status(200).json({
      success: true,
      message: "Database connected",
      timestamp: result[0][0].now
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api/cache", cacheRoutes);

app.use(errorHandler);

module.exports = app;
