class SingleFlight {
  constructor() {
    this.inFlight = new Map();
  }

  execute(key, loader) {
    if (this.inFlight.has(key)) {
      return this.inFlight.get(key);
    }

    const promise = Promise.resolve().then(loader);

    this.inFlight.set(key, promise);

    return promise.finally(() => {
      if (this.inFlight.get(key) === promise) {
        this.inFlight.delete(key);
      }
    });
  }

  getStats() {
    return {
      activeRequests: this.inFlight.size
    };
  }
}

module.exports = SingleFlight;