
class DoublyLinkedList {
  constructor() {
    this.head = { next: null, prev: null };
    this.tail = { next: null, prev: null };

    this.head.next = this.tail;
    this.tail.prev = this.head;

    this.size = 0;
  }

  addFirst(node) {
    node.next = this.head.next;
    node.prev = this.head;

    this.head.next.prev = node;
    this.head.next = node;

    this.size++;
  }

  remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;

    node.prev = null;
    node.next = null;

    this.size--;
  }

  removeLast() {
    if (this.size === 0) return null;

    const node = this.tail.prev;
    this.remove(node);

    return node;
  }

  isEmpty() {
    return this.size === 0;
  }
}

module.exports = DoublyLinkedList;
