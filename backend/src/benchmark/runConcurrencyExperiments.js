import { runStampedeBenchmark } from "./stampedeBenchmark.js";

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

const concurrencyLevels = [10, 50, 100, 500, 1000];
const measuredRuns = 5;

const results = [];

for (const requestCount of concurrencyLevels) {
  const trials = [];

  for (let run = 0; run < measuredRuns; run++) {
    const result = await runStampedeBenchmark({
      requestCount,
      databaseDelayMs: 50
    });

    trials.push(result);
  }

  const normalTimes = trials.map(
    trial => trial.withoutSingleFlight.durationMs
  );

  const protectedTimes = trials.map(
    trial => trial.withSingleFlight.durationMs
  );

  results.push({
    requests: requestCount,
    runs: measuredRuns,
    normalLoaderCalls: trials[0].withoutSingleFlight.loaderCalls,
    protectedLoaderCalls: trials[0].withSingleFlight.loaderCalls,
    medianNormalMs: Number(median(normalTimes).toFixed(3)),
    medianProtectedMs: Number(median(protectedTimes).toFixed(3)),
    callsAvoided: trials[0].callsAvoided,
    reductionPercentage: trials[0].reductionPercentage
  });
}

console.table(results);