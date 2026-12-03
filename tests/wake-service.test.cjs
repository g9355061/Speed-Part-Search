const assert = require('node:assert/strict');
const { mkdtempSync, writeFileSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');

function scenario(codes) {
  const dir = mkdtempSync(join(tmpdir(), 'wake-test-'));
  try {
    writeFileSync(join(dir, 'codes'), codes.join('\n') + '\n');
    writeFileSync(join(dir, 'curl'), [
      '#!/usr/bin/env bash',
      'set -eu',
      'n=$(cat "$MOCK_DIR/count" 2>/dev/null || echo 0)',
      'n=$((n+1)); echo "$n" > "$MOCK_DIR/count"',
      'code=$(sed -n "${n}p" "$MOCK_DIR/codes")',
      'printf "%s" "${code:-503}"',
      '[ "$code" != 000 ]',
    ].join('\n') + '\n', {mode: 0o755});
    const result = spawnSync('bash', ['.github/scripts/wake-service.sh'], {
      env: {...process.env, PATH: `${dir}:${process.env.PATH}`, MOCK_DIR: dir,
        BASE_URL: 'https://example.invalid/', CRON_SECRET: 'test-only-secret', WAKE_RETRY_DELAY_SECONDS: '0'},
      encoding: 'utf8', timeout: 10000,
    });
    assert.ok(!result.stdout.includes('test-only-secret'));
    assert.equal(result.error, undefined);
    return {status: result.status, attempts: Number(readFileSync(join(dir, 'count'), 'utf8'))};
  } finally { rmSync(dir, {recursive: true, force: true}); }
}
test('cold-start 502 and connection failure retry until ready', () => {
  assert.deepEqual(scenario(['502', '000', '200']), {status: 0, attempts: 3});
});
test('authorization errors and redirects fail immediately', () => {
  for (const code of ['401', '403', '307']) assert.deepEqual(scenario([code, '200']), {status: 1, attempts: 1});
});
test('unavailable service stops after bounded retries', () => {
  assert.deepEqual(scenario(['503']), {status: 1, attempts: 6});
});
