
class TTLCache {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error("Capacity must be a positive integer");
    }

    this.capacity = capacity;
    this.cache = new Map();
    this.evictions = 0;
    this.expirations = 0;
  }

  get(key) {
    if (!this.cache.has(key)) {
      return -1;
    }

    const entry = this.cache.get(key);

    // Check whether the entry has expired.
    if (Date.now() >= entry.expiry) {
      this.cache.delete(key);
      this.expirations++;

      return -1;
    }

    return entry.value;
  }

  set(key, value, ttl) {
    if (typeof ttl !== "number" || !Number.isFinite(ttl) || ttl <= 0) {
      throw new Error("TTL must be a positive number");
    }

    // Updating an existing key.
    if (this.cache.has(key)) {
      this.cache.set(key, {
        value,
        expiry: Date.now() + ttl
      });

      return null;
    }

    let evictedKey = null;

    if (this.cache.size >= this.capacity) {
      evictedKey = this.cache.keys().next().value;

      this.cache.delete(evictedKey);
      this.evictions++;
    }

    this.cache.set(key, {
      value,
      expiry: Date.now() + ttl
    });

    return evictedKey;
  }

  getStats() {
    return {
      capacity: this.capacity,
      size: this.cache.size,
      evictions: this.evictions,
      expirations: this.expirations,
      keys: [...this.cache.keys()]
    };
  }
}

module.exports = TTLCache;
