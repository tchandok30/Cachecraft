
import { describe, it, expect, vi } from "vitest";
import TTLCache from "./TTLCache.js";

describe("TTL Cache Tests", () => {

  it("should store and retrieve a value before expiration", () => {
    const cache = new TTLCache(2);

    cache.set("A", 100, 5000);

    expect(cache.get("A")).toBe(100);
  });

  it("should return a miss after expiration", () => {
    vi.useFakeTimers();

    const cache = new TTLCache(2);

    cache.set("A", 100, 1000);

    vi.advanceTimersByTime(1100);

    expect(cache.get("A")).toBe(-1);
    expect(cache.getStats().expirations).toBe(1);

    vi.useRealTimers();
  });

  it("should refresh expiry when updating an existing key", () => {
    vi.useFakeTimers();

    const cache = new TTLCache(2);

    cache.set("A", 100, 1000);

    vi.advanceTimersByTime(800);

    cache.set("A", 200, 2000);

    vi.advanceTimersByTime(1000);

    expect(cache.get("A")).toBe(200);

    vi.useRealTimers();
  });

  it("should evict an entry when capacity is full", () => {
    const cache = new TTLCache(2);

    cache.set("A", 100, 5000);
    cache.set("B", 200, 5000);

    const evicted = cache.set("C", 300, 5000);

    expect(evicted).toBe("A");
    expect(cache.get("A")).toBe(-1);
  });

  it("should reject invalid TTL values", () => {
    const cache = new TTLCache(2);

    expect(() => cache.set("A", 100, 0)).toThrow();
    expect(() => cache.set("B", 200, -100)).toThrow();
  });

});
