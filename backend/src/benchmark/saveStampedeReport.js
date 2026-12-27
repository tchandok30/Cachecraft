import { runStampedeBenchmark } from "./stampedeBenchmark.js";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const concurrencyLevels = [10, 50, 100, 500, 1000];
const warmupRuns = 2;
const measuredRuns = 5;
const databaseDelayMs = 50;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

async function runExperiments() {
  const report = {
    project: "CacheCraft",
    experiment: "Cache Stampede Protection",
    generatedAt: new Date().toISOString(),

    environment: {
      nodeVersion: process.version,
      platform: process.platform,
      architecture: process.arch
    },

    methodology: {
      warmupRuns,
      measuredRuns,
      databaseDelayMs,
      concurrencyLevels
    },

    results: []
  };

  for (const requestCount of concurrencyLevels) {
    console.log(`Running ${requestCount} concurrent requests...`);

    // Warm-up
    for (let i = 0; i < warmupRuns; i++) {
      await runStampedeBenchmark({
        requestCount,
        databaseDelayMs
      });
    }

    // Measured trials
    const trials = [];

    for (let i = 0; i < measuredRuns; i++) {
      trials.push(
        await runStampedeBenchmark({
          requestCount,
          databaseDelayMs
        })
      );
    }

    const normalTimes = trials.map(
      trial => trial.withoutSingleFlight.durationMs
    );

    const protectedTimes = trials.map(
      trial => trial.withSingleFlight.durationMs
    );

    report.results.push({
      concurrency: requestCount,
      normalLoaderCalls: trials[0].withoutSingleFlight.loaderCalls,
      protectedLoaderCalls: trials[0].withSingleFlight.loaderCalls,
      callsAvoided: trials[0].callsAvoided,
      reductionPercentage: trials[0].reductionPercentage,

      medianNormalDurationMs: Number(
        median(normalTimes).toFixed(3)
      ),

      medianProtectedDurationMs: Number(
        median(protectedTimes).toFixed(3)
      ),

      individualTrials: trials
    });
  }

  const reportsDirectory = path.join(__dirname, "../../reports");

  await mkdir(reportsDirectory, { recursive: true });

  const reportPath = path.join(
    reportsDirectory,
    "stampede-report.json"
  );

  await writeFile(
    reportPath,
    JSON.stringify(report, null, 2)
  );

  console.log("\nExperiment completed!");
  console.log("Report saved:", reportPath);

  console.table(
    report.results.map(result => ({
      concurrency: result.concurrency,
      normalCalls: result.normalLoaderCalls,
      protectedCalls: result.protectedLoaderCalls,
      callsAvoided: result.callsAvoided,
      reduction: `${result.reductionPercentage}%`,
      normalMs: result.medianNormalDurationMs,
      protectedMs: result.medianProtectedDurationMs
    }))
  );
}

runExperiments().catch(error => {
  console.error("Experiment failed:", error);
  process.exitCode = 1;
});