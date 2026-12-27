
const { performance } = require("node:perf_hooks");

const LRUCache = require("../cache/LRUCache");
const FIFOCache = require("../cache/FIFOCache");
const LFUCache = require("../cache/LFUCache");

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function runBenchmark(CacheClass, requests, capacity) {
  const cache = new CacheClass(capacity);

  let hits = 0;
  let misses = 0;
  const latencies = [];

  const start = performance.now();

  for (const key of requests) {
    const operationStart = performance.now();

    const value = cache.get(key);

    if (value === -1) {
      misses++;
      cache.set(key, key);
    } else {
      hits++;
    }

    latencies.push(performance.now() - operationStart);
  }

  const durationMs = performance.now() - start;
  const stats = cache.getStats();

  return {
    requests: requests.length,
    hits,
    misses,
    hitRatio: hits / requests.length,
    missRatio: misses / requests.length,
    evictions: stats.evictions,
    durationMs,
    throughput: requests.length / (durationMs / 1000),
    avgLatencyUs:
      latencies.reduce((sum, value) => sum + value, 0) /
      requests.length * 1000,
    p50LatencyUs: percentile(latencies, 50) * 1000,
    p95LatencyUs: percentile(latencies, 95) * 1000,
    p99LatencyUs: percentile(latencies, 99) * 1000
  };
}

function comparePolicies(requests, capacity, warmupRuns = 2, measuredRuns = 5) {
  const policies = {
    LRU: LRUCache,
    FIFO: FIFOCache,
    LFU: LFUCache
  };

  const results = {};

  for (const [name, CacheClass] of Object.entries(policies)) {
    // Warm-up: discard these measurements.
    for (let i = 0; i < warmupRuns; i++) {
      runBenchmark(CacheClass, requests, capacity);
    }

    const runs = [];

    for (let i = 0; i < measuredRuns; i++) {
      runs.push(runBenchmark(CacheClass, requests, capacity));
    }

    results[name] = {
      requests: requests.length,
      runs: measuredRuns,

      // These metrics should be identical for each deterministic run.
      hits: runs[0].hits,
      misses: runs[0].misses,
      hitRatio: Number(runs[0].hitRatio.toFixed(4)),
      missRatio: Number(runs[0].missRatio.toFixed(4)),
      evictions: runs[0].evictions,

      medianDurationMs: Number(
        median(runs.map(run => run.durationMs)).toFixed(3)
      ),

      medianThroughput: Math.round(
        median(runs.map(run => run.throughput))
      ),

      medianAvgLatencyUs: Number(
        median(runs.map(run => run.avgLatencyUs)).toFixed(3)
      ),

      medianP50LatencyUs: Number(
        median(runs.map(run => run.p50LatencyUs)).toFixed(3)
      ),

      medianP95LatencyUs: Number(
        median(runs.map(run => run.p95LatencyUs)).toFixed(3)
      ),

      medianP99LatencyUs: Number(
        median(runs.map(run => run.p99LatencyUs)).toFixed(3)
      )
    };
  }

  return results;
}

module.exports = {
  runBenchmark,
  comparePolicies
};
