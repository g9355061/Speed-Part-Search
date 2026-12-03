import assert from 'node:assert/strict';
import { TtlLruCache } from '../src/lib/ttl-lru-cache';
import { createLocationLookup, lookupLoginLocation } from '../src/lib/login-location';

async function main() {
  let now = 0;
  const cache = new TtlLruCache<string>({ maxEntries: 2, ttlMs: 10, maxBytes: 100 }, () => now);
  cache.set('a', 'one'); cache.set('b', 'two');
  assert.equal(cache.get('a'), 'one');
  cache.set('c', 'three');
  assert.equal(cache.get('b'), undefined); // least recently used
  now = 10;
  assert.equal(cache.size, 0); // exact expiry, including untouched keys
  cache.set('d', 'four');
  now = 19; assert.equal(cache.get('d'), 'four');
  now = 20; assert.equal(cache.get('d'), undefined); // get does not extend TTL
  const bytes = new TtlLruCache<string>({ maxEntries: 10, ttlMs: 10, maxBytes: 12 });
  bytes.set('a', '12345'); bytes.set('b', '67890');
  assert.equal(bytes.get('a'), undefined); // byte budget before entry budget
  assert.equal(bytes.get('b'), '67890');
  bytes.set('b', 'x'.repeat(100));
  assert.equal(bytes.size, 0); // oversized replacement never leaves stale value
  bytes.set('漢', '字'.repeat(4));
  assert.equal(bytes.size, 0); // counts UTF-8 bytes, not characters

  let calls = 0, active = 0, peak = 0;
  const lookup = createLocationLookup(async () => {
    calls++; active++; peak = Math.max(peak, active);
    await new Promise(r => setTimeout(r, 5));
    active--; return { city: 'Test', country: 'US' };
  });
  assert.equal(await lookup('invalid; exit 1'), null);
  const a = lookup('8.8.8.8'), duplicate = lookup('8.8.8.8'), b = lookup('1.1.1.1');
  assert.equal(a, duplicate); // collapse duplicate concurrent logins
  await Promise.all([a, b]);
  await lookup('8.8.8.8');
  assert.equal(calls, 2); assert.equal(peak, 1);
  assert.equal(await createLocationLookup(async () => { throw Error('failed'); })('8.8.8.8'), null);
  let release!: () => void;
  const gate = new Promise<void>(r => { release = r; });
  const busy = createLocationLookup(async () => { await gate; return null; });
  const queued = Array.from({length: 16}, (_, i) => busy(`8.8.8.${i + 1}`));
  assert.equal(await busy('9.9.9.9'), null); // no unbounded subprocess queue
  release(); await Promise.all(queued);

  // Real local database lookup in a child: preserves city/country without
  // retaining the GeoIP binary buffers in this process or sending IPs elsewhere.
  const before = process.memoryUsage().arrayBuffers;
  const actual = await lookupLoginLocation('8.8.8.8');
  assert.equal(actual?.country, 'US');
  assert.ok(process.memoryUsage().arrayBuffers - before < 20 * 1024 * 1024);
  console.log('memory-cost: TTL, LRU, payload budget, serialized/deduplicated GeoIP, failure fallback and real child lookup passed');
}
main().catch(e => { console.error(e); process.exitCode = 1; });
