#!/usr/bin/env node
/**
 * Assert skill-documented API paths/methods exist in OpenAPI.
 * Local mode: ADN_OPENAPI_PATH or ../www/public/openapi.json
 * Standalone: https://audiodelivery.net/openapi.json
 */
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const DOCUMENTED = [
  { method: 'post', path: '/v1/upload_session' },
  { method: 'get', path: '/v1/upload_session/{upload_session_id}' },
  { method: 'post', path: '/v1/upload/{upload_session_id}/track' },
  { method: 'get', path: '/v1/track/{track_id}' },
  { method: 'post', path: '/v1/play_session/{scope}' },
  { method: 'get', path: '/v1/play_session/{play_session_id}' },
  { method: 'get', path: '/v1/play/{play_session_id}/{play_track_id}' },
  { method: 'get', path: '/v1/play/{play_session_id}/{play_track_id}/{variant_index}/download' },
  { method: 'post', path: '/v1/api_key' },
  { method: 'get', path: '/v1/track' },
  { method: 'get', path: '/v1/track/{track_id}/processing' },
  { method: 'get', path: '/v1/output_preset' },
  { method: 'post', path: '/v1/output_preset' },
  { method: 'get', path: '/v1/output_preset/{output_preset_id}' },
  { method: 'post', path: '/v1/output_preset/apply_category' },
  { method: 'post', path: '/v1/track/{track_id}/output' },
  { method: 'get', path: '/v1/stream/{track_id}/{api_key}' },
  { method: 'put', path: '/v1/organization/{organization_id}/webhooks' },
  { method: 'post', path: '/v1/organization/{organization_id}/webhooks/test' },
  { method: 'get', path: '/v1/usage' },
  { method: 'get', path: '/v1/usage/plays' },
  { method: 'get', path: '/v1/usage/delivery' },
  { method: 'get', path: '/v1/usage/uploads' },
  { method: 'get', path: '/v1/usage/ai' },
  { method: 'post', path: '/v1/subscription/checkout' },
  { method: 'post', path: '/v1/subscription/portal' },
  { method: 'post', path: '/v1/ai_credits/topup' },
  // Legacy aliases the skill still names as deprecated.
  { method: 'get', path: '/v1/variant' },
  { method: 'get', path: '/v1/variant/{variant_id}' },
];

// Never commit a machine-specific absolute path into the stamp.
const displaySource = (src) => (/^https?:/.test(src) ? src : relative(ROOT, src));

async function loadOpenApi() {
  const localCandidates = [
    process.env.ADN_OPENAPI_PATH,
    join(ROOT, '..', 'audiodn-mono', 'www', 'public', 'openapi.json'),
    join(ROOT, '..', 'www', 'public', 'openapi.json'),
  ].filter(Boolean);

  for (const p of localCandidates) {
    if (existsSync(p)) {
      return {
        source: p,
        spec: JSON.parse(readFileSync(p, 'utf8')),
      };
    }
  }

  const url = process.env.ADN_OPENAPI_URL || 'https://audiodelivery.net/openapi.json';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch OpenAPI ${url}: ${res.status}`);
  return { source: url, spec: await res.json() };
}

function pathExists(paths, template) {
  return Object.prototype.hasOwnProperty.call(paths, template);
}

const { source, spec } = await loadOpenApi();
const paths = spec.paths || {};
const errors = [];

for (const { method, path } of DOCUMENTED) {
  if (!pathExists(paths, path)) {
    errors.push(`Missing path ${path}`);
    continue;
  }
  const ops = paths[path];
  if (!ops[method]) {
    errors.push(`Missing method ${method.toUpperCase()} ${path}`);
  }
}

const meta = {
  retrievedAt: new Date().toISOString(),
  source: displaySource(source),
  openapiVersion: spec.info?.version || null,
  title: spec.info?.title || null,
};

mkdirSync(join(ROOT, 'submission'), { recursive: true });
writeFileSync(
  join(ROOT, 'submission', 'openapi-audit-stamp.json'),
  `${JSON.stringify(meta, null, 2)}\n`,
);

if (errors.length) {
  for (const e of errors) console.error(`ERROR ${e}`);
  console.error(`OpenAPI source: ${source}`);
  process.exit(1);
}

console.log(`audit-openapi: ok (${DOCUMENTED.length} operations) from ${displaySource(source)}`);
