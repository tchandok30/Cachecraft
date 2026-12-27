import { runStampedeBenchmark } from "./stampedeBenchmark.js";

const result = await runStampedeBenchmark({
  requestCount: 100,
  databaseDelayMs: 50
});

console.log(
  JSON.stringify(result, null, 2)
);