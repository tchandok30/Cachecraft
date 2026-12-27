function replayEvents(events, capacity) {
  const cache = new Map();
  const history = [];

  for (const event of events) {
    const { type, key, reason, frequency, policy } = event;

    if (type === "INSERT") {
      cache.set(key, {
        value: event.value ?? null,
        frequency: frequency ?? 1
      });
    }

    else if (type === "UPDATE") {
      if (cache.has(key)) {
        const entry = cache.get(key);

        cache.delete(key);

        cache.set(key, {
          ...entry,
          value: event.value ?? entry.value,
          frequency: frequency ?? entry.frequency
        });
      }
    }

    else if (type === "HIT") {
  if (cache.has(key)) {
    const entry = cache.get(key);

    if (policy === "LRU") {
      cache.delete(key);
      cache.set(key, entry);
    }

    else if (policy === "LFU") {
      cache.set(key, {
        ...entry,
        frequency: frequency ?? entry.frequency + 1
      });
    }
  }
}

    else if (type === "EVICTION" || type === "EXPIRATION") {
      cache.delete(key);
    }

    history.push({
      step: history.length + 1,
      event: type,
      key,
      policy,
      reason: reason ?? null,
      frequency: frequency ?? null,

      // Most recently used key appears last.
      cacheState: Array.from(cache.entries()).map(([key, data]) => ({
        key,
        ...data
      })),

      size: cache.size,
      capacity
    });
  }

  return history;
}

module.exports = replayEvents;