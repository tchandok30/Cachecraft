import "dotenv/config";
import mysql from "mysql2/promise";
import { performance } from "node:perf_hooks";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import CacheAsideService from "../services/cacheAside.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0
});

const concurrencyLevels = [10, 50, 100, 500];
const warmupRuns = 1;
const measuredRuns = 5;

async function setupDatabase() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS cachecraft_stampede_products (
      id INT PRIMARY KEY,
      name VARCHAR(100) NOT NULL
    )
  `);

  await pool.execute(
    `INSERT INTO cachecraft_stampede_products (id, name)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name)`,
    [1, "CacheCraft Test Product"]
  );

  console.log("MySQL test data ready!");
}

async function loadProduct(id) {
  const [rows] = await pool.execute(
    "SELECT id, name FROM cachecraft_stampede_products WHERE id = ?",
    [id]
  );

  return rows[0] ?? null;
}

async function runWithoutSingleFlight(requestCount) {
  let loaderCalls = 0;

  const start = performance.now();

  await Promise.all(
    Array.from({ length: requestCount }, async () => {
      loaderCalls++;
      return loadProduct(1);
    })
  );

  return {
    durationMs: performance.now() - start,
    loaderCalls
  };
}

async function runWithSingleFlight(requestCount) {
  const service = new CacheAsideService(100);

  const start = performance.now();

  await Promise.all(
    Array.from({ length: requestCount }, () =>
      service.get("product:1", async () => {
        return loadProduct(1);
      })
    )
  );

  const durationMs = performance.now() - start;
  const stats = service.getStats();

  return {
    durationMs,
    loaderCalls: stats.loaderCalls,
    cacheHits: stats.cacheHits,
    cacheMisses: stats.cacheMisses
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

async function runExperiments() {
  await setupDatabase();

  const report = {
    project: "CacheCraft",
    experiment: "Real MySQL Cache Stampede",
    generatedAt: new Date().toISOString(),
    methodology: {
      database: "MySQL",
      warmupRuns,
      measuredRuns,
      concurrencyLevels,
      cachePolicy: "LRU",
      sameKey: "product:1"
    },
    results: []
  };

  for (const requestCount of concurrencyLevels) {
    console.log(`\nTesting ${requestCount} concurrent requests...`);

    // Warm-up
    for (let i = 0; i < warmupRuns; i++) {
      await runWithoutSingleFlight(requestCount);
      await runWithSingleFlight(requestCount);
    }

    const normalRuns = [];
    const protectedRuns = [];

    // Measured trials
    for (let i = 0; i < measuredRuns; i++) {
      normalRuns.push(
        await runWithoutSingleFlight(requestCount)
      );

      protectedRuns.push(
        await runWithSingleFlight(requestCount)
      );
    }

    const normalDuration = median(
      normalRuns.map(run => run.durationMs)
    );

    const protectedDuration = median(
      protectedRuns.map(run => run.durationMs)
    );

    const normalCalls = normalRuns[0].loaderCalls;
    const protectedCalls = protectedRuns[0].loaderCalls;

    const callsAvoided = normalCalls - protectedCalls;

    report.results.push({
      concurrency: requestCount,
      normalLoaderCalls: normalCalls,
      protectedLoaderCalls: protectedCalls,
      callsAvoided,
      reductionPercentage: Number(
        ((callsAvoided / normalCalls) * 100).toFixed(2)
      ),
      medianNormalDurationMs: Number(normalDuration.toFixed(3)),
      medianProtectedDurationMs: Number(protectedDuration.toFixed(3))
    });
  }

  const reportDirectory = path.join(__dirname, "../../reports");

  await mkdir(reportDirectory, { recursive: true });

  const reportPath = path.join(
    reportDirectory,
    "mysql-stampede-report.json"
  );

  await writeFile(
    reportPath,
    JSON.stringify(report, null, 2)
  );

  console.log("\nMySQL stampede experiment completed!");
  console.table(report.results);
  console.log("Report saved:", reportPath);
}

runExperiments()
  .catch(error => {
    console.error("Experiment failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });