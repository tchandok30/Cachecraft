import { describe, it, expect, vi } from "vitest";
const SingleFlight = require("./SingleFlight");

describe("SingleFlight", () => {
  it("should execute only one loader for concurrent requests", async () => {
    const singleFlight = new SingleFlight();

    const loader = vi.fn(async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
      return { id: 1, name: "CacheCraft" };
    });

    const results = await Promise.all([
      singleFlight.execute("user:1", loader),
      singleFlight.execute("user:1", loader),
      singleFlight.execute("user:1", loader)
    ]);

    expect(loader).toHaveBeenCalledTimes(1);
    expect(results[0]).toEqual(results[1]);
    expect(results[1]).toEqual(results[2]);
  });

  it("should allow a new request after the previous one finishes", async () => {
    const singleFlight = new SingleFlight();
    const loader = vi.fn(async () => "success");

    await singleFlight.execute("user:1", loader);
    await singleFlight.execute("user:1", loader);

    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("should clean up after loader failure", async () => {
    const singleFlight = new SingleFlight();

    await expect(
      singleFlight.execute("user:1", async () => {
        throw new Error("Database failed");
      })
    ).rejects.toThrow("Database failed");

    expect(singleFlight.getStats().activeRequests).toBe(0);
  });
});