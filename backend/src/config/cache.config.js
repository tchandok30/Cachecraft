const LRUCache = require("../cache/LRUCache");
const FIFOCache = require("../cache/FIFOCache");
const LFUCache = require("../cache/LFUCache");

const cachePolicies = {
  LRU: LRUCache,
  FIFO: FIFOCache,
  LFU: LFUCache
};

module.exports = cachePolicies;