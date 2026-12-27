
import { describe, it, expect } from "vitest";
import FIFOCache from "./FIFOCache.js";

describe("FIFO Cache Tests", () => {

  it("should insert and retrieve values", () => {
    const cache = new FIFOCache(2);

    cache.set("A", 10);
    cache.set("B", 20);

    expect(cache.get("A")).toBe(10);
    expect(cache.get("B")).toBe(20);
  });

  it("should return -1 for missing keys", () => {
    const cache = new FIFOCache(2);

    expect(cache.get("X")).toBe(-1);
  });

  it("should evict the first inserted key", () => {
    const cache = new FIFOCache(2);

    cache.set("A", 10);
    cache.set("B", 20);
    cache.get("A");

    const evicted = cache.set("C", 30);

    expect(evicted).toBe("A");
    expect(cache.get("A")).toBe(-1);
    expect(cache.get("B")).toBe(20);
    expect(cache.get("C")).toBe(30);
  });

  it("should not change insertion order when updating a key", () => {
    const cache = new FIFOCache(2);

    cache.set("A", 10);
    cache.set("B", 20);
    cache.set("A", 100);

    expect(cache.getStats().keys).toEqual(["A", "B"]);
  });

  it("should track evictions", () => {
    const cache = new FIFOCache(2);

    cache.set("A", 10);
    cache.set("B", 20);
    cache.set("C", 30);

    expect(cache.getStats().evictions).toBe(1);
  });

});
