import { describe, it, expect, vi } from "vitest";
import CacheAsideService from "./cacheAside.service.js";

describe("CacheAsideService", () => {
  it("returns cached data without calling loader again", async () => {
    const service = new CacheAsideService(10);
    const loader = vi.fn(async () => "Product A");

    const first = await service.get("product:1", loader);
    const second = await service.get("product:1", loader);

    expect(first).toBe("Product A");
    expect(second).toBe("Product A");
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("coalesces 100 concurrent requests", async () => {
    const service = new CacheAsideService(10);

    const loader = vi.fn(async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
      return "Product A";
    });

    const results = await Promise.all(
      Array.from({ length: 100 }, () =>
        service.get("product:1", loader)
      )
    );

    expect(loader).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(100);
    expect(results.every(value => value === "Product A")).toBe(true);
  });

  it("loads different keys independently", async () => {
    const service = new CacheAsideService(10);

    const loaderA = vi.fn(async () => "A");
    const loaderB = vi.fn(async () => "B");

    const results = await Promise.all([
      service.get("product:1", loaderA),
      service.get("product:2", loaderB)
    ]);

    expect(results).toEqual(["A", "B"]);
    expect(loaderA).toHaveBeenCalledTimes(1);
    expect(loaderB).toHaveBeenCalledTimes(1);
  });

  it("retries after loader failure", async () => {
    const service = new CacheAsideService(10);

    const loader = vi.fn()
      .mockRejectedValueOnce(new Error("Database failed"))
      .mockResolvedValueOnce("Recovered");

    await expect(
      service.get("product:1", loader)
    ).rejects.toThrow("Database failed");

    const result = await service.get("product:1", loader);

    expect(result).toBe("Recovered");
    expect(loader).toHaveBeenCalledTimes(2);
  });
});