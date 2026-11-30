"""Queue starter for milestone review. Dequeue and overflow checks are unfinished."""
class Queue:
    def __init__(self):
        self.items = []

    def enqueue(self, item):
        self.items.append(item)
