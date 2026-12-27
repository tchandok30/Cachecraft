
import { describe, it, expect } from "vitest";
import LFUCache from "./LFUCache.js";

describe("LFU Cache Tests", () => {

  it("should insert and retrieve values", () => {
    const cache = new LFUCache(2);

    cache.set("A", 10);
    cache.set("B", 20);

    expect(cache.get("A")).toBe(10);
    expect(cache.get("B")).toBe(20);
  });

  it("should return -1 for missing keys", () => {
    const cache = new LFUCache(2);

    expect(cache.get("X")).toBe(-1);
  });

  it("should evict the least frequently used key", () => {
    const cache = new LFUCache(2);

    cache.set("A", 10);
    cache.set("B", 20);

    cache.get("A");
    cache.get("A");
    cache.get("B");

    const evicted = cache.set("C", 30);

    expect(evicted).toBe("B");
    expect(cache.get("B")).toBe(-1);
  });

  it("should use LRU to break frequency ties", () => {
    const cache = new LFUCache(2);

    cache.set("A", 10);
    cache.set("B", 20);

    cache.get("A");

    const evicted = cache.set("C", 30);

    expect(evicted).toBe("B");
  });

  it("should update existing keys", () => {
    const cache = new LFUCache(2);

    cache.set("A", 10);
    cache.set("A", 100);

    expect(cache.get("A")).toBe(100);
    expect(cache.getStats().size).toBe(1);
  });

  it("should track evictions", () => {
    const cache = new LFUCache(2);

    cache.set("A", 10);
    cache.set("B", 20);
    cache.set("C", 30);

    expect(cache.getStats().evictions).toBe(1);
  });

});
