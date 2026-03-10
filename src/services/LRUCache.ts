interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class LRUCache<T> {
  private capacity: number;
  private ttlMs: number;
  private cache: Map<string | number, CacheEntry<T>>;
  private intervalId: NodeJS.Timeout;
  
  public hits: number = 0;
  public misses: number = 0;

  constructor(capacity: number, ttlSeconds: number) {
    this.capacity = capacity;
    this.ttlMs = ttlSeconds * 1000;
    this.cache = new Map();
    
    // Background cleanup task runs every ttlMs / 2 to be safe
    this.intervalId = setInterval(() => this.cleanup(), this.ttlMs / 2);
  }

  public get size(): number {
    return this.cache.size;
  }

  public get(key: string | number): T | undefined {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.misses++;
      return undefined;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      this.misses++;
      return undefined;
    }

    // Refresh LRU order by deleting and re-inserting
    this.cache.delete(key);
    this.cache.set(key, entry);
    
    this.hits++;
    return entry.value;
  }

  public set(key: string | number, value: T): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.capacity) {
      // Delete oldest entry (first item in Map)
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs
    });
  }

  public delete(key: string | number): void {
    this.cache.delete(key);
  }

  public clear(): void {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  public stop(): void {
    clearInterval(this.intervalId);
  }
}