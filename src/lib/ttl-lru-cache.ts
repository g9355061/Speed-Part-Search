/** Small process-local cache: fixed expiry, LRU eviction, and a payload budget.
 * No housekeeping timer or background traffic, so idle services can sleep.
 */
export class TtlLruCache<T> {
  private entries = new Map<string, { value: T; expiresAt: number; bytes: number }>();
  private bytes = 0;

  constructor(private options: { maxEntries: number; ttlMs: number; maxBytes: number }, private now = Date.now) {}

  private remove(key: string) {
    const entry = this.entries.get(key);
    if (entry) this.bytes -= entry.bytes;
    this.entries.delete(key);
  }

  private prune() {
    const now = this.now();
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.remove(key);
    }
  }

  get(key: string): T | undefined {
    this.prune();
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    this.prune();
    this.remove(key);
    const bytes = Buffer.byteLength(key) + Buffer.byteLength(JSON.stringify(value) ?? '');
    if (bytes > this.options.maxBytes || this.options.maxEntries < 1) return;
    while (this.entries.size >= this.options.maxEntries || this.bytes + bytes > this.options.maxBytes) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.remove(oldest.value);
    }
    this.entries.set(key, { value, bytes, expiresAt: this.now() + this.options.ttlMs });
    this.bytes += bytes;
  }

  get size() {
    this.prune();
    return this.entries.size;
  }
}
