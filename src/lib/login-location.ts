import { execFile } from 'node:child_process';
import { isIP } from 'node:net';
import { TtlLruCache } from './ttl-lru-cache';

type Location = { city: string | null; country: string | null };
// Keep the existing local GeoIP database and city information, but load its
// ~100 MB buffers only in a short-lived child, never in the Next.js process.
const LOOKUP_SCRIPT = `
  const match = require('geoip-lite').lookup(process.argv[1]);
  process.stdout.write(JSON.stringify(match ? {city: match.city || null, country: match.country || null} : null));
`;

function runLookup(ip: string): Promise<Location | null> {
  return new Promise((resolve) => {
    execFile(process.execPath, ['-e', LOOKUP_SCRIPT, ip], {
      cwd: process.cwd(), timeout: 5000, maxBuffer: 4096,
    }, (error, stdout) => {
      if (error) return resolve(null); // Location must never prevent a login log.
      try {
        const value = JSON.parse(stdout);
        resolve(value && (typeof value.city === 'string' || value.city === null)
          && (typeof value.country === 'string' || value.country === null) ? value : null);
      } catch { resolve(null); }
    });
  });
}

export function createLocationLookup(run = runLookup) {
  const cache = new TtlLruCache<Location | null>({ maxEntries: 128, ttlMs: 24 * 60 * 60 * 1000, maxBytes: 64 * 1024 });
  const pending = new Map<string, Promise<Location | null>>();
  let tail: Promise<unknown> = Promise.resolve();

  return (ip: string): Promise<Location | null> => {
    if (!isIP(ip)) return Promise.resolve(null);
    const cached = cache.get(ip);
    if (cached !== undefined) return Promise.resolve(cached);
    const existing = pending.get(ip);
    if (existing) return existing;
    // Serialize memory-heavy lookups; cap queued work during bursts. Always
    // preserve the login/IP record even if best-effort city lookup is skipped.
    if (pending.size >= 16) return Promise.resolve(null);
    const result = tail.then(() => run(ip)).catch(() => null).then((location) => {
      cache.set(ip, location);
      pending.delete(ip);
      return location;
    });
    pending.set(ip, result);
    tail = result;
    return result;
  };
}

export const lookupLoginLocation = createLocationLookup();
