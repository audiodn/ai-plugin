import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const TIME_KEYS = new Set(['auditedAt', 'retrievedAt', 'generatedAt']);
const strip = (obj) => JSON.stringify(obj, (k, v) => (TIME_KEYS.has(k) ? undefined : v));

/**
 * Write a JSON stamp only when something other than its timestamps changed,
 * so CI runs and routine syncs do not churn committed files.
 */
export function writeStamp(file, data, { force = false } = {}) {
  let prev = null;
  try {
    prev = JSON.parse(readFileSync(file, 'utf8'));
  } catch {}
  if (!force && prev && strip(prev) === strip(data)) return false;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  return true;
}
