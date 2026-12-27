
import { describe, it, expect } from "vitest";
import replayEvents from "./eventReplay.js";
import LRUCache from "../cache/LRUCache.js";
import FIFOCache from "../cache/FIFOCache.js";
import LFUCache from "../cache/LFUCache.js";
describe("Cache Event Replay", () => {
it("should preserve FIFO order after a HIT", () => {
  const events = [
    { type: "INSERT", policy: "FIFO", key: "A", value: 100 },
    { type: "INSERT", policy: "FIFO", key: "B", value: 200 },
    { type: "HIT", policy: "FIFO", key: "B" },
    { type: "EVICTION", policy: "FIFO", key: "A" },
    { type: "INSERT", policy: "FIFO", key: "C", value: 300 }
  ];

  const history = replayEvents(events, 2);

  const keys = history[history.length - 1]
    .cacheState.map(item => item.key);

  expect(keys).toEqual(["B", "C"]);
});it("should update LFU frequency after a HIT", () => {
  const events = [
    { type: "INSERT", policy: "LFU", key: "A", value: 100, frequency: 1 },
    { type: "INSERT", policy: "LFU", key: "B", value: 200, frequency: 1 },
    { type: "HIT", policy: "LFU", key: "A", frequency: 2 },
    { type: "HIT", policy: "LFU", key: "A", frequency: 3 }
  ];

  const history = replayEvents(events, 2);

  const a = history[history.length - 1]
    .cacheState.find(item => item.key === "A");

  expect(a.frequency).toBe(3);
});

it("should replay LFU eviction correctly", () => {
  const events = [
    { type: "INSERT", policy: "LFU", key: "A", value: 100, frequency: 1 },
    { type: "INSERT", policy: "LFU", key: "B", value: 200, frequency: 1 },
    { type: "HIT", policy: "LFU", key: "A", frequency: 2 },
    { type: "EVICTION", policy: "LFU", key: "B", reason: "LEAST_FREQUENTLY_USED", frequency: 1 },
    { type: "INSERT", policy: "LFU", key: "C", value: 300, frequency: 1 }
  ];

  const history = replayEvents(events, 2);

  const keys = history[history.length - 1]
    .cacheState.map(item => item.key);

  expect(keys).toContain("A");
  expect(keys).toContain("C");
  expect(keys).not.toContain("B");
});
it("should match actual LFU cache state after replay", () => {
  const cache = new LFUCache(2);

  cache.set("A", 100);
  cache.set("B", 200);

  cache.get("A");
  cache.get("A");

  cache.set("C", 300);

  const events = cache.getEvents();
  const history = replayEvents(events, 2);

  const replayedKeys = history[history.length - 1]
    .cacheState.map(item => item.key);

  const actualKeys = cache.getStats().entries.map(item => item.key);

  expect(replayedKeys).toContain("A");
  expect(replayedKeys).toContain("C");
  expect(replayedKeys).not.toContain("B");

  expect(replayedKeys.sort()).toEqual(actualKeys.sort());
});
it("should preserve LFU policy and values in events", () => {
  const cache = new LFUCache(2);

  cache.set("A", 100);
  cache.set("B", 200);
  cache.get("A");
  cache.set("C", 300);

  const events = cache.getEvents();

  expect(events[0].policy).toBe("LFU");
  expect(events[0].value).toBe(100);

  expect(events.some(event =>
    event.type === "EVICTION" && event.key === "B"
  )).toBe(true);
});

it("should match actual LRU cache state after replay", () => {
  const cache = new LRUCache(2);

  cache.set("A", 100);
  cache.set("B", 200);
  cache.get("A");
  cache.set("C", 300);

  const events = cache.getEvents();
  const history = replayEvents(events, 2);

  const replayedKeys = history[history.length - 1]
    .cacheState.map(item => item.key);

  const actualKeys = cache.getStats().keys;

  expect(replayedKeys).toEqual([...actualKeys].reverse());
});
it("should match actual FIFO cache state after replay", () => {
  const cache = new FIFOCache(2);

  cache.set("A", 100);
  cache.set("B", 200);
  cache.get("B");
  cache.set("C", 300);

  const events = cache.getEvents();
  const history = replayEvents(events, 2);

  const replayedKeys = history[history.length - 1]
    .cacheState.map(item => item.key);

  const actualKeys = cache.getStats().keys;

  expect(replayedKeys).toEqual(actualKeys);
});

it("should update LRU order after a HIT", () => {
  const events = [
    { type: "INSERT", policy: "LRU", key: "A", value: 100 },
    { type: "INSERT", policy: "LRU", key: "B", value: 200 },
    { type: "HIT", policy: "LRU", key: "A" }
  ];

  const history = replayEvents(events, 2);

  const keys = history[2].cacheState.map(item => item.key);

  expect(keys).toEqual(["B", "A"]);
});
it("should replay actual LRU cache events", () => {
  const cache = new LRUCache(2);

  cache.set("A", 100);
  cache.set("B", 200);
  cache.get("A");
  cache.set("C", 300);

  const events = cache.getEvents();

  const history = replayEvents(events, 2);

  expect(history).toHaveLength(events.length);

  // B should have been evicted
  expect(history[history.length - 1].cacheState.map(
    item => item.key
  )).toContain("A");

  expect(history[history.length - 1].cacheState.map(
    item => item.key
  )).toContain("C");

  expect(history[history.length - 1].cacheState.map(
    item => item.key
  )).not.toContain("B");
});
  it("should reconstruct cache state after insertions", () => {
    const events = [
      { type: "INSERT", key: "A", value: 100 },
      { type: "INSERT", key: "B", value: 200 }
    ];

    const history = replayEvents(events, 2);

    expect(history).toHaveLength(2);
    expect(history[1].size).toBe(2);
  });

  it("should remove an evicted entry", () => {
    const events = [
      { type: "INSERT", key: "A", value: 100 },
      { type: "INSERT", key: "B", value: 200 },
      { type: "EVICTION", key: "A", reason: "FIRST_IN_FIRST_OUT" },
      { type: "INSERT", key: "C", value: 300 }
    ];

    const history = replayEvents(events, 2);

    expect(history[2].cacheState.map(item => item.key)).toEqual(["B"]);
    expect(history[3].size).toBe(2);
  });

  it("should preserve eviction reason", () => {
    const events = [
      {
        type: "EVICTION",
        key: "A",
        reason: "LEAST_FREQUENTLY_USED"
      }
    ];

    const history = replayEvents(events, 2);

    expect(history[0].reason).toBe("LEAST_FREQUENTLY_USED");
  });
});
