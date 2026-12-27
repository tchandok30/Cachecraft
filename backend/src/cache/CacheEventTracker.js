class CacheEventTracker {
  constructor(policy) {
    this.policy = policy;
    this.events = [];
  }

  record(type, details = {}) {
    this.events.push({
      type,
      policy: this.policy,
      timestamp: Date.now(),
      ...details
    });
  }

  getEvents() {
    return this.events;
  }

  getSummary() {
    const summary = {};

    for (const event of this.events) {
      summary[event.type] = (summary[event.type] || 0) + 1;
    }

    return summary;
  }

  clear() {
    this.events = [];
  }
}

module.exports = CacheEventTracker;