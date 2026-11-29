"""Reference deliverable. Run python examples/bounded_queue.py with Python 3.12."""
from collections import deque


class BoundedQueue:
    """A fixed-capacity FIFO queue with explicit overflow and underflow."""
    def __init__(self, capacity: int):
        if capacity < 1:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self.items = deque()

    def enqueue(self, item):
        if len(self.items) >= self.capacity:
            raise OverflowError("queue is full")
        self.items.append(item)

    def dequeue(self):
        return self.items.popleft()


if __name__ == "__main__":
    queue = BoundedQueue(2)
    queue.enqueue("first")
    queue.enqueue("second")
    try:
        queue.enqueue("third")
    except OverflowError:
        pass
    else:
        raise AssertionError("overflow must reject")
    assert queue.dequeue() == "first"
    assert queue.dequeue() == "second"
