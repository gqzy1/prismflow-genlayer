# Bounded FIFO queue — implementation and reproduction

This Python 3.12 module implements a fixed-capacity FIFO with explicit overflow handling.
It has no third-party dependencies.

- Enqueue appends to the tail when capacity remains.
- Enqueue raises OverflowError at capacity and preserves the queue.
- Dequeue removes the oldest item from the head.
- Dequeue raises IndexError when empty.

## Complete implementation and runnable example

Save the block as queue_review.py and run python queue_review.py.
The example checks overflow, unchanged contents, FIFO order and underflow.
Success prints "queue checks passed".

```python
from collections import deque


class BoundedQueue:
    def __init__(self, capacity: int):
        if not isinstance(capacity, int) or capacity <= 0:
            raise ValueError("positive integer capacity required")
        self._capacity = capacity
        self._items = deque()

    def enqueue(self, item: str) -> None:
        if len(self._items) >= self._capacity:
            raise OverflowError("queue is full")
        self._items.append(item)

    def dequeue(self) -> str:
        return self._items.popleft()


def check() -> None:
    queue = BoundedQueue(2)
    queue.enqueue("first")
    queue.enqueue("second")
    try:
        queue.enqueue("third")
    except OverflowError:
        pass
    else:
        raise AssertionError("capacity was exceeded")
    assert queue.dequeue() == "first"
    assert queue.dequeue() == "second"
    try:
        queue.dequeue()
    except IndexError:
        pass
    else:
        raise AssertionError("empty queue yielded an item")


if __name__ == "__main__":
    check()
    print("queue checks passed")
```
