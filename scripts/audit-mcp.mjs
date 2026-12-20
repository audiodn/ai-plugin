#!/usr/bin/env node
/**
 * Audit MCP tool annotation readiness from local mcp sources.
 * Reads annotation presets from mcp/src/tools/types.ts and inventories every
 * `adn_*` tool in every mcp/src/tools/*.ts file (classified by the preset it
 * spreads into `annotations`).
 * Writes submission/mcp-audit-stamp.json. Soft-exit 0 for documentation CI.
 */
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MCP_URL = 'https://mcp.audiodelivery.net/mcp';
const MCP_ROOT = join(ROOT, '..', 'mcp');

function findLocalTypes() {
  const candidates = [
    process.env.ADN_MCP_TYPES_PATH,
    join(MCP_ROOT, 'src', 'tools', 'types.ts'),
  ].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return null;
}

function parsePreset(text, name) {
  const re = new RegExp(
    `export const ${name}:[\\s\\S]*?=\\s*\\{([\\s\\S]*?)\\n\\};`,
  );
  const m = text.match(re);
  if (!m) return null;
  const body = m[1];
  const bool = (key) => {
    const hit = body.match(new RegExp(`${key}:\\s*(true|false)`));
    return hit ? hit[1] === 'true' : undefined;
  };
  return {
    readOnlyHint: bool('readOnlyHint'),
    destructiveHint: bool('destructiveHint'),
    idempotentHint: bool('idempotentHint'),
    openWorldHint: bool('openWorldHint'),
  };
}

// Classify a tool from the annotation preset its definition spreads in.
// The window runs from the tool's `name:` to the next tool's `name:`, so a
// neighbour's annotations never leak in.
const PRESET_ANNOTATIONS = {
  DESTRUCTIVE: { kind: 'destructive', readOnlyHint: false, openWorldHint: true, destructiveHint: true },
  WRITE_IDEMPOTENT: { kind: 'write-idempotent', readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  WRITE: { kind: 'write', readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  LOCAL_READ_ONLY: { kind: 'knowledge', readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  READ_ONLY: { kind: 'api-read', readOnlyHint: true, openWorldHint: true, destructiveHint: false },
};

function inventoryTools(toolFiles) {
  const tools = [];
  for (const file of toolFiles) {
    const text = readFileSync(file, 'utf8');
    const nameRe = /name:\s*'(adn_[a-z0-9_]+)'/g;
    const hits = [...text.matchAll(nameRe)];
    hits.forEach((match, i) => {
      const end = i + 1 < hits.length ? hits[i + 1].index : text.length;
      const slice = text.slice(match.index, end);
      const preset = slice.match(/annotations:\s*\{\s*\.\.\.([A-Z_]+)/)?.[1];
      const gated = /gated:\s*'delete'/.test(slice);
      const ann = PRESET_ANNOTATIONS[gated ? 'DESTRUCTIVE' : preset] || null;
      tools.push({
        name: match[1],
        file: relative(MCP_ROOT, file),
        preset: preset || null,
        ...(ann || { kind: 'unknown' }),
        missing: ann ? [] : ['annotations'],
        gated: gated || undefined,
        blocker: !ann,
      });
    });
  }
  return tools.sort((a, b) => a.name.localeCompare(b.name));
}

const typesPath = findLocalTypes();
let typesOk = false;
let presets = {};
if (typesPath) {
  const text = readFileSync(typesPath, 'utf8');
  presets = {
    READ_ONLY: parsePreset(text, 'READ_ONLY'),
    WRITE: parsePreset(text, 'WRITE'),
    WRITE_IDEMPOTENT: parsePreset(text, 'WRITE_IDEMPOTENT'),
    DESTRUCTIVE: parsePreset(text, 'DESTRUCTIVE'),
    LOCAL_READ_ONLY: parsePreset(text, 'LOCAL_READ_ONLY'),
  };
  typesOk =
    presets.WRITE?.destructiveHint === false &&
    presets.WRITE_IDEMPOTENT?.destructiveHint === false &&
    presets.READ_ONLY?.destructiveHint === false &&
    presets.LOCAL_READ_ONLY?.destructiveHint === false &&
    presets.DESTRUCTIVE?.destructiveHint === true;
}

const toolsDir = join(MCP_ROOT, 'src', 'tools');
const toolFiles = existsSync(toolsDir)
  ? readdirSync(toolsDir)
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
      .sort()
      .map((f) => join(toolsDir, f))
  : [];
const tools = inventoryTools(toolFiles);
const names = tools.map((t) => t.name);
const duplicates = names.filter((n, i) => names.indexOf(n) !== i);
let mcpVersion = null;
try {
  mcpVersion = JSON.parse(readFileSync(join(MCP_ROOT, 'package.json'), 'utf8')).version;
} catch {
  /* standalone checkout without ../mcp */
}

// A write tool is an OpenAI blocker only if the WRITE preset still omits destructiveHint:false.
for (const t of tools) {
  if ((t.kind === 'write' || t.kind === 'write-idempotent') && !typesOk) {
    t.blocker = true;
    t.missing = ['destructiveHint'];
  }
}

const blockers = tools.filter((t) => t.blocker);
const summary = {
  auditedAt: new Date().toISOString(),
  mcpVersion,
  hostedUrl: MCP_URL,
  registryName: 'net.audiodelivery/mcp',
  npmPackage: '@audiodn/mcp',
  // Relative to the mcp checkout so no machine-specific path is committed.
  localTypesPath: typesPath ? relative(MCP_ROOT, typesPath) : null,
  toolFiles: toolFiles.map((f) => relative(MCP_ROOT, f)),
  writePresetHasDestructiveFalse: typesOk,
  presets,
  toolCount: tools.length,
  duplicateToolNames: [...new Set(duplicates)],
  openaiBlockers: blockers.map((t) => t.name),
  tools,
};

mkdirSync(join(ROOT, 'submission'), { recursive: true });
writeFileSync(
  join(ROOT, 'submission', 'mcp-audit-stamp.json'),
  `${JSON.stringify(summary, null, 2)}\n`,
);

console.log(
  `audit-mcp: inventoried ${tools.length} tools from ${toolFiles.length} files in mcp/src/tools (mcp ${mcpVersion ?? 'not found'})`,
);
if (duplicates.length) console.log(`WARN duplicate tool names: ${[...new Set(duplicates)].join(', ')}`);
const unannotated = tools.filter((t) => t.kind === 'unknown').map((t) => t.name);
if (unannotated.length) console.log(`BLOCKER: tools without an annotation preset: ${unannotated.join(', ')}`);
console.log(`hosted: ${MCP_URL}`);
console.log(`WRITE destructiveHint:false present: ${typesOk}`);
console.log(`OpenAI annotation blockers: ${blockers.length}`);
if (!typesOk) {
  console.log('BLOCKER: non-destructive presets missing destructiveHint: false (fix in mcp repo)');
}
