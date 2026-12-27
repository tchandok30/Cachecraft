import { performance } from "node:perf_hooks";
import CacheAsideService from "../services/cacheAside.service.js";

async function runWithoutSingleFlight(requestCount, databaseDelayMs) {
  let loaderCalls = 0;

  const loader = async () => {
    loaderCalls++;

    await new Promise(resolve =>
      setTimeout(resolve, databaseDelayMs)
    );

    return "Product A";
  };

  const start = performance.now();

  await Promise.all(
    Array.from({ length: requestCount }, () => loader())
  );

  return {
    durationMs: Number((performance.now() - start).toFixed(3)),
    loaderCalls
  };
}

async function runWithSingleFlight(requestCount, databaseDelayMs) {
  const service = new CacheAsideService(100);
  let loaderCalls = 0;

  const loader = async () => {
    loaderCalls++;

    await new Promise(resolve =>
      setTimeout(resolve, databaseDelayMs)
    );

    return "Product A";
  };

  const start = performance.now();

  await Promise.all(
    Array.from({ length: requestCount }, () =>
      service.get("product:1", loader)
    )
  );

  return {
    durationMs: Number((performance.now() - start).toFixed(3)),
    loaderCalls
  };
}

export async function runStampedeBenchmark({
  requestCount = 100,
  databaseDelayMs = 50
} = {}) {
  const without = await runWithoutSingleFlight(
    requestCount,
    databaseDelayMs
  );

  const withSingleFlight = await runWithSingleFlight(
    requestCount,
    databaseDelayMs
  );

  const callsAvoided = without.loaderCalls - withSingleFlight.loaderCalls;

  return {
    configuration: {
      requestCount,
      databaseDelayMs
    },
    withoutSingleFlight: without,
    withSingleFlight,
    callsAvoided,
    reductionPercentage: Number(
      ((callsAvoided / without.loaderCalls) * 100).toFixed(2)
    )
  };
}