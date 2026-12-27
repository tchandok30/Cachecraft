
import { describe, it, expect } from "vitest";
import CacheEventTracker from "./CacheEventTracker.js";

describe("Cache Event Tracker", () => {
  it("should record cache events", () => {
    const tracker = new CacheEventTracker();

    tracker.record("HIT", { key: "A" });
    tracker.record("MISS", { key: "B" });

    expect(tracker.getEvents()).toHaveLength(2);
  });

  it("should generate an event summary", () => {
    const tracker = new CacheEventTracker();

    tracker.record("HIT");
    tracker.record("HIT");
    tracker.record("MISS");

    expect(tracker.getSummary()).toEqual({
      HIT: 2,
      MISS: 1
    });
  });

  it("should clear recorded events", () => {
    const tracker = new CacheEventTracker();

    tracker.record("INSERT", { key: "A" });
    tracker.clear();

    expect(tracker.getEvents()).toHaveLength(0);
  });
});
