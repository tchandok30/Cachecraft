const CacheEventTracker = require("./CacheEventTracker");
class FIFOCache {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error("Capacity must be a positive integer");
    }
    this.eventTracker = new CacheEventTracker();
    this.capacity = capacity;
    this.cache = new Map();
    this.evictions = 0;
    this.eventTracker = new CacheEventTracker("FIFO");
  }

 get(key) {
  if (!this.cache.has(key)) {
    this.eventTracker.record("MISS", { key });
    return -1;
  }

  this.eventTracker.record("HIT", { key });
  return this.cache.get(key);
}

  set(key, value) {
  if (this.cache.has(key)) {
    this.cache.set(key, value);
    this.eventTracker.record("UPDATE", { key ,value });
    return null;
  }

  let evictedKey = null;

  if (this.cache.size >= this.capacity) {
    evictedKey = this.cache.keys().next().value;
    this.cache.delete(evictedKey);
    this.evictions++;

    this.eventTracker.record("EVICTION", {
      key: evictedKey,
      reason: "FIRST_IN_FIRST_OUT"
    });
  }

  this.cache.set(key, value);

  this.eventTracker.record("INSERT", { key ,  value
 });

  return evictedKey;
}
getEvents() {
  return this.eventTracker.getEvents();
}
  getStats() {
    return {
      capacity: this.capacity,
      size: this.cache.size,
      evictions: this.evictions,
      keys: [...this.cache.keys()]
    };
  }
}

module.exports = FIFOCache;
