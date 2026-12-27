
class LFUNode {
  constructor(key, value) {
    this.key = key;
    this.value = value;
    this.frequency = 1;

    this.prev = null;
    this.next = null;
  }
}

module.exports = LFUNode;
