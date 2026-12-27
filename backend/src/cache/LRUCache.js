const CacheEventTracker = require("./CacheEventTracker");
const Node = require("./Node");

class LRUCache {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error("Capacity must be a positive integer");
    }

    this.capacity = capacity;
    this.cache = new Map();
    this.evictions = 0;
    this.eventTracker = new CacheEventTracker("LRU");
    this.head = new Node(null, null);
    this.tail = new Node(null, null);
 
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  insertAtFront(node) {
    node.next = this.head.next;
    node.prev = this.head;

    this.head.next.prev = node;
    this.head.next = node;
  }

 get(key) {
  if (!this.cache.has(key)) {
    this.eventTracker.record("MISS", { key });
    return -1;
  }

  const node = this.cache.get(key);

  this.remove(node);
  this.insertAtFront(node);

  this.eventTracker.record("HIT", { key });

  return node.value;
}
  set(key, value) {
  if (this.cache.has(key)) {
    const node = this.cache.get(key);

    node.value = value;
    this.remove(node);
    this.insertAtFront(node);

    this.eventTracker.record("UPDATE", {
      key,
      value
    });

    return null;
  }

  const newNode = new Node(key, value);

  this.cache.set(key, newNode);
  this.insertAtFront(newNode);

  let evictedKey = null;

  if (this.cache.size > this.capacity) {
    const lruNode = this.tail.prev;

    this.remove(lruNode);
    this.cache.delete(lruNode.key);

    this.evictions++;
    evictedKey = lruNode.key;

    this.eventTracker.record("EVICTION", {
      key: evictedKey,
      reason: "LEAST_RECENTLY_USED"
    });
  }

  this.eventTracker.record("INSERT", {
    key,
    value
  });

  return evictedKey;
}
getEvents() {
  return this.eventTracker.getEvents();
}
  getStats() {
    const keys = [];

    let current = this.head.next;

    while (current !== this.tail) {
      keys.push(current.key);
      current = current.next;
    }

    return {
      capacity: this.capacity,
      size: this.cache.size,
      evictions: this.evictions,
      keys
    };
  }
}

module.exports = LRUCache;
