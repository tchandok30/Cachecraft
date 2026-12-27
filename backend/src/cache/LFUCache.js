const CacheEventTracker = require("./CacheEventTracker");
const LFUNode = require("./LFUNode");
const DoublyLinkedList = require("./DoublyLinkedList");

class LFUCache {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error("Capacity must be a positive integer");
    }
    this.eventTracker = new CacheEventTracker("LFU");
    this.capacity = capacity;
    this.cache = new Map();
    this.frequencyMap = new Map();
   
    this.minFrequency = 0;
    this.evictions = 0;
  }

  getFrequencyList(frequency) {
    if (!this.frequencyMap.has(frequency)) {
      this.frequencyMap.set(frequency, new DoublyLinkedList());
    }

    return this.frequencyMap.get(frequency);
  }

  increaseFrequency(node) {
    const oldFrequency = node.frequency;
    const oldList = this.frequencyMap.get(oldFrequency);

    oldList.remove(node);

    if (oldList.isEmpty()) {
      this.frequencyMap.delete(oldFrequency);

      if (this.minFrequency === oldFrequency) {
        this.minFrequency++;
      }
    }

    node.frequency++;

    this.getFrequencyList(node.frequency).addFirst(node);
  }

  get(key) {
  if (!this.cache.has(key)) {
    this.eventTracker.record("MISS", { key });
    return -1;
  }

  const node = this.cache.get(key);
  this.increaseFrequency(node);

  this.eventTracker.record("HIT", {
    key,
    frequency: node.frequency
  });

  return node.value;
}

  set(key, value) {
  // Case 1: Key already exists
  if (this.cache.has(key)) {
    const node = this.cache.get(key);

    node.value = value;
    this.increaseFrequency(node);

    this.eventTracker.record("UPDATE", {
      key,
      value,
      frequency: node.frequency
    });

    return null;
  }

  let evictedKey = null;

  // Case 2: Cache is full
  if (this.cache.size >= this.capacity) {
    const list = this.frequencyMap.get(this.minFrequency);
    const evictedNode = list.removeLast();

    evictedKey = evictedNode.key;

    this.cache.delete(evictedKey);
    this.evictions++;

    this.eventTracker.record("EVICTION", {
      key: evictedKey,
      reason: "LEAST_FREQUENTLY_USED",
      frequency: evictedNode.frequency
    });

    if (list.isEmpty()) {
      this.frequencyMap.delete(this.minFrequency);
    }
  }

  // Case 3: Insert new key
  const newNode = new LFUNode(key, value);

  this.cache.set(key, newNode);
  this.minFrequency = 1;

  this.getFrequencyList(1).addFirst(newNode);

  this.eventTracker.record("INSERT", {
    key,
    value,
    frequency: 1
  });

  return evictedKey;
}
getEvents() {
  return this.eventTracker.getEvents();
}
  getStats() {
    const entries = [];

    for (const [frequency, list] of this.frequencyMap) {
      let current = list.head.next;

      while (current !== list.tail) {
        entries.push({
          key: current.key,
          value: current.value,
          frequency
        });

        current = current.next;
      }
    }

    return {
      capacity: this.capacity,
      size: this.cache.size,
      evictions: this.evictions,
      minFrequency: this.minFrequency,
      entries
    };
  }
}

module.exports = LFUCache;
