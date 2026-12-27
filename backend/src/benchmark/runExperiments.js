
const fs = require("fs");
const path = require("path");

const generateWorkload = require("./workloadGenerator");
const { comparePolicies } = require("./benchmarkRunner");

const workloads = [
  "uniform",
  "hotspot",
  "sequential",
  "looping",
  "temporal-shift",
  "scan-pollution"
];

const config = {
  requestCount: 10000,
  keyRange: 1000,
  capacity: 100,
  warmupRuns: 2,
  measuredRuns: 5
};

const report = {
  project: "CacheCraft",
  generatedAt: new Date().toISOString(),
  config,
  experiments: {}
};

for (const workloadType of workloads) {
  console.log(`Running ${workloadType}...`);

  const requests = generateWorkload(
    workloadType,
    config.requestCount,
    config.keyRange
  );

  report.experiments[workloadType] = comparePolicies(
    requests,
    config.capacity,
    config.warmupRuns,
    config.measuredRuns
  );
}

const reportDirectory = path.join(__dirname, "../../reports");

fs.mkdirSync(reportDirectory, { recursive: true });

const reportPath = path.join(
  reportDirectory,
  "benchmark-report.json"
);

fs.writeFileSync(
  reportPath,
  JSON.stringify(report, null, 2)
);

console.log("\nAll experiments completed!");
console.log("Report saved at:", reportPath);
