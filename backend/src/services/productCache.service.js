
const CacheAsideRepository = require("../repositories/cacheAside.repository");
const CacheAsideService = require("./cacheAside.service");
const SingleFlight = require("../cache/SingleFlight");
const { performance } = require("node:perf_hooks");

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

class ProductCacheService {
  constructor() {
    this.cacheService = new CacheAsideService(100);
  }

  async getProduct(id) {
    return this.cacheService.get(
      `product:${id}`,
      () => CacheAsideRepository.findProductById(id)
    );
  }

  getStats() {
    return this.cacheService.getStats();
  }

  async runExperiment({ productId, concurrency }) {
    // Verify that the requested product exists.
    const product = await CacheAsideRepository.findProductById(productId);

    if (!product) {
      const error = new Error("Product not found");
      error.statusCode = 404;
      throw error;
    }

    const simulatedDelay = 50;

    // Experiment A: Without SingleFlight.
    const runWithoutProtection = async () => {
      let loaderCalls = 0;

      const start = performance.now();

      const requests = Array.from(
        { length: concurrency },
        async () => {
          loaderCalls++;

          await sleep(simulatedDelay);

          return CacheAsideRepository.findProductById(productId);
        }
      );

      const settled = await Promise.allSettled(requests);

      const durationMs = performance.now() - start;

      const successful = settled.filter(
        (result) =>
          result.status === "fulfilled" && result.value !== null
      ).length;

      return {
        requests: concurrency,
        loaderCalls,
        successful,
        failed: concurrency - successful,
        durationMs: Number(durationMs.toFixed(2))
      };
    };

    // Experiment B: With SingleFlight.
    const runWithSingleFlight = async () => {
      let loaderCalls = 0;

      // A fresh instance prevents interference from other requests.
      const singleFlight = new SingleFlight();

      const key = `experiment:product:${productId}`;

      const start = performance.now();

      const requests = Array.from(
        { length: concurrency },
        () =>
          singleFlight.execute(key, async () => {
            loaderCalls++;

            await sleep(simulatedDelay);

            return CacheAsideRepository.findProductById(productId);
          })
      );

      const settled = await Promise.allSettled(requests);

      const durationMs = performance.now() - start;

      const successful = settled.filter(
        (result) =>
          result.status === "fulfilled" && result.value !== null
      ).length;

      return {
        requests: concurrency,
        loaderCalls,
        successful,
        failed: concurrency - successful,
        durationMs: Number(durationMs.toFixed(2))
      };
    };

    // Run the two experiments separately.
    const withoutProtection = await runWithoutProtection();
    const withSingleFlight = await runWithSingleFlight();

    const callsAvoided =
      withoutProtection.loaderCalls - withSingleFlight.loaderCalls;

    const reductionPercent =
      withoutProtection.loaderCalls > 0
        ? Number(
            (
              (callsAvoided / withoutProtection.loaderCalls) * 100
            ).toFixed(2)
          )
        : 0;

    return {
      product,
      concurrency,
      simulatedLoaderDelayMs: simulatedDelay,
      withoutProtection,
      withSingleFlight,
      callsAvoided,
      reductionPercent,
      note: "SingleFlight is in-process and applies within one Node.js instance."
    };
  }
}

module.exports = new ProductCacheService();
