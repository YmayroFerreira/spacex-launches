export interface TtlCacheOptions {
  ttlMs: number;
  maxEntries?: number;
  now?: () => number;
  onStaleServed?: (key: string, error: unknown) => void;
}

interface Entry<T> {
  value: T;
  expiresAt: number;
}

export class TtlCache<T> {
  private readonly entries = new Map<string, Entry<T>>();
  private readonly inFlight = new Map<string, Promise<T>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;
  private readonly onStaleServed: ((key: string, error: unknown) => void) | undefined;

  constructor(options: TtlCacheOptions) {
    this.ttlMs = options.ttlMs;
    this.maxEntries = options.maxEntries ?? 200;
    this.now = options.now ?? Date.now;
    this.onStaleServed = options.onStaleServed;
  }

  getOrLoad(key: string, loader: () => Promise<T>): Promise<T> {
    const entry = this.entries.get(key);
    if (entry && entry.expiresAt > this.now()) {
      return Promise.resolve(entry.value);
    }

    const pending = this.inFlight.get(key);
    if (pending) {
      return pending;
    }

    const promise = Promise.resolve()
      .then(loader)
      .then(
        (value) => {
          this.set(key, value);
          return value;
        },
        (error: unknown) => {
          if (entry) {
            this.onStaleServed?.(key, error);
            return entry.value;
          }
          throw error;
        },
      )
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  get size(): number {
    return this.entries.size;
  }

  set(key: string, value: T): void {
    this.entries.delete(key);
    this.entries.set(key, { value, expiresAt: this.now() + this.ttlMs });

    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
  }
}
