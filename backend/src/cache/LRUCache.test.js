
import { describe, it, expect } from "vitest";
import LRUCache from "./LRUCache.js";

describe("LRU Cache Tests", () => {

it("should maintain correct MRU to LRU order", () => {
  const cache = new LRUCache(3);

  cache.set("A", 10);
  cache.set("B", 20);
  cache.set("C", 30);

  cache.get("A");

  expect(cache.getStats().keys).toEqual(["A", "C", "B"]);
});

it("should track evictions correctly", () => {
  const cache = new LRUCache(2);

  cache.set("A", 10);
  cache.set("B", 20);

  const evictedKey = cache.set("C", 30);

  expect(evictedKey).toBe("A");
  expect(cache.getStats().evictions).toBe(1);
});

  it("should insert and retrieve values", () => {
    const cache = new LRUCache(2);

    cache.set("A", 100);
    cache.set("B", 200);

    expect(cache.get("A")).toBe(100);
    expect(cache.get("B")).toBe(200);
  });

  it("should return -1 for missing keys", () => {
    const cache = new LRUCache(2);

    expect(cache.get("X")).toBe(-1);
  });

  it("should evict the least recently used key", () => {
    const cache = new LRUCache(2);

    cache.set("A", 100);
    cache.set("B", 200);
    cache.get("A");
    cache.set("C", 300);

    expect(cache.get("B")).toBe(-1);
    expect(cache.get("A")).toBe(100);
    expect(cache.get("C")).toBe(300);
  });

  it("should update existing keys without increasing size", () => {
    const cache = new LRUCache(2);

    cache.set("A", 100);
    cache.set("A", 500);

    expect(cache.get("A")).toBe(500);
    expect(cache.getStats().size).toBe(1);
  });

  it("should evict the oldest key when no key is accessed", () => {
    const cache = new LRUCache(2);

    cache.set("A", 100);
    cache.set("B", 200);
    cache.set("C", 300);

    expect(cache.get("A")).toBe(-1);
  });

});
