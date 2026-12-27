
const generateWorkload = require("../benchmark/workloadGenerator");
const { comparePolicies } = require("../benchmark/benchmarkRunner");
const benchmarkRepository = require("../repositories/benchmark.repository");

class BenchmarkService {
  async runBenchmark({
    workload = "hotspot",
    requestCount = 10000,
    keyRange = 1000,
    capacity = 100,
    warmupRuns = 2,
    measuredRuns = 5
  }) {
    const validWorkloads = [
      "uniform",
      "hotspot",
      "sequential",
      "looping",
      "temporal-shift",
      "scan-pollution"
    ];

    if (!validWorkloads.includes(workload)) {
      throw new Error("Invalid workload type");
    }

    if (
      !Number.isInteger(requestCount) ||
      requestCount <= 0 ||
      !Number.isInteger(keyRange) ||
      keyRange <= 0 ||
      !Number.isInteger(capacity) ||
      capacity <= 0 ||
      capacity > keyRange
    ) {
      throw new Error("Invalid benchmark configuration");
    }

    const requests = generateWorkload(
      workload,
      requestCount,
      keyRange
    );

    const results = comparePolicies(
      requests,
      capacity,
      warmupRuns,
      measuredRuns
    );

    const experiment = {
      workload,
      requestCount,
      keyRange,
      capacity,
      warmupRuns,
      measuredRuns,
      results
    };

    const experimentId = await benchmarkRepository.create(experiment);

    return {
      experimentId,
      configuration: {
        workload,
        requestCount,
        keyRange,
        capacity,
        warmupRuns,
        measuredRuns
      },
      results
    };
  }

  async getHistory() {
    return benchmarkRepository.findAll();
  }

  async getExperimentById(id) {
    const experiment = await benchmarkRepository.findById(id);

    if (!experiment) {
      const error = new Error("Experiment not found");
      error.statusCode = 404;
      throw error;
    }

    return experiment;
  }
}

module.exports = new BenchmarkService();
