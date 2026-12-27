const LRUCache = require("../cache/LRUCache.js");
const SingleFlight = require("../cache/SingleFlight.js");

class CacheAsideService {
  constructor(capacity = 100) {
    this.cache = new LRUCache(capacity);
    this.singleFlight = new SingleFlight();

    this.stats = {
      cacheHits: 0,
      cacheMisses: 0,
      loaderCalls: 0
    };
  }

  async get(key, loader) {
    const cachedValue = this.cache.get(key);

    if (cachedValue !== -1) {
      this.stats.cacheHits++;
      return cachedValue;
    }

    this.stats.cacheMisses++;

    return this.singleFlight.execute(key, async () => {
      this.stats.loaderCalls++;

      const value = await loader();

      if (value !== undefined && value !== null) {
        this.cache.set(key, value);
      }

      return value;
    });
  }

  getStats() {
    return {
      ...this.stats,
      cache: this.cache.getStats(),
      singleFlight: this.singleFlight.getStats()
    };
  }
}

module.exports = CacheAsideService;