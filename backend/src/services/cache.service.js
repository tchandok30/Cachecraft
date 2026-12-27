const cachePolicies = require("../config/cache.config");
const replayEvents = require("../benchmark/eventReplay");

class CacheService {
  simulate({ policy, capacity, operations }) {
    const CacheClass = cachePolicies[policy];

    if (!CacheClass) {
      throw new Error("Invalid cache policy");
    }

    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error("Capacity must be a positive integer");
    }

    if (!Array.isArray(operations) || operations.length === 0) {
      throw new Error("Operations must be a non-empty array");
    }

    const cache = new CacheClass(capacity);
    const results = [];

    for (const operation of operations) {
      const { type, key, value } = operation;

      if (typeof key !== "string" || !["get", "set"].includes(type)) {
        throw new Error("Invalid cache operation");
      }

      if (type === "set") {
        const evictedKey = cache.set(key, value);

        results.push({
          operation: "SET",
          key,
          value,
          evictedKey
        });
      } else {
        results.push({
          operation: "GET",
          key,
          value: cache.get(key)
        });
      }
    }

    return {
      policy,
      capacity,
      results,
      history: replayEvents(cache.getEvents(), capacity),
      finalStats: cache.getStats()
    };
  }
}

module.exports = new CacheService();