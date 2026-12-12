import math
import threading
import time
from collections import OrderedDict, deque
from dataclasses import dataclass
from typing import Callable

WINDOW_SECONDS = 60.0
MAX_KEYS = 10_000

DEFAULT_LIMITS = {"health": 300, "ai": 20, "compute": 45, "general": 120}


@dataclass(frozen=True)
class RateDecision:
    allowed: bool
    limit: int
    remaining: int
    reset_seconds: int
    retry_after: int


class SlidingWindowRateLimiter:
    def __init__(
        self,
        window: float = WINDOW_SECONDS,
        max_keys: int = MAX_KEYS,
        clock: Callable[[], float] = time.monotonic,
    ):
        self._window = window
        self._max_keys = max_keys
        self._clock = clock
        self._hits: "OrderedDict[str, deque[float]]" = OrderedDict()
        self._lock = threading.Lock()

    def hit(self, key: str, limit: int) -> RateDecision:
        now = self._clock()
        with self._lock:
            stamps = self._hits.get(key)
            if stamps is None:
                stamps = deque()
                self._hits[key] = stamps
            cutoff = now - self._window
            while stamps and stamps[0] <= cutoff:
                stamps.popleft()
            self._hits.move_to_end(key)

            if len(stamps) >= limit:
                wait = max(1, math.ceil(stamps[0] + self._window - now))
                decision = RateDecision(False, limit, 0, wait, wait)
            else:
                stamps.append(now)
                reset = max(1, math.ceil(stamps[0] + self._window - now))
                decision = RateDecision(True, limit, limit - len(stamps), reset, 0)

            while len(self._hits) > self._max_keys:
                self._hits.popitem(last=False)
            return decision

    def size(self) -> int:
        with self._lock:
            return len(self._hits)
