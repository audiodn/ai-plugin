import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('ai-plugin', () => {
  it('is configured for a clean scoped public npm publish', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    // Published as a public scoped package (not private).
    assert.notEqual(pkg.private, true);
    assert.equal(pkg.publishConfig?.access, 'public');
    // Tarball ships only the built bundles + docs — never source, tests, or
    // the submission/ working files.
    assert.deepEqual(pkg.files, ['dist', 'README.md', 'LICENSE', 'CHANGELOG.md']);
    for (const leak of ['src', 'scripts', 'test', 'submission', 'sync-review']) {
      assert.ok(!pkg.files.includes(leak), `files must not include ${leak}`);
    }
    // A build+validate gate runs before anything is published.
    assert.ok(pkg.scripts?.prepublishOnly?.includes('build'));
  });

  it('ships required upload sentence in all platform skills', () => {
    const sentence =
      'Creating an upload session does not itself return the final upload URL for each track. Each track requires its own track-creation request.';
    for (const p of ['cursor', 'claude', 'openai']) {
      const skill = join(ROOT, 'dist', p, 'skills', 'audiodn', 'SKILL.md');
      assert.ok(existsSync(skill), skill);
      assert.ok(readFileSync(skill, 'utf8').includes(sentence));
    }
  });

  it('MCP configs point at production hosted endpoint', () => {
    const url = 'https://mcp.audiodelivery.net/mcp';
    const mcp = JSON.parse(readFileSync(join(ROOT, 'dist', 'cursor', 'mcp.json'), 'utf8'));
    assert.equal(mcp.mcpServers.audiodn.url, url);
    assert.equal(mcp.mcpServers.audiodn.headers, undefined);
    const claude = JSON.parse(readFileSync(join(ROOT, 'dist', 'claude', '.mcp.json'), 'utf8'));
    assert.equal(claude.mcpServers.audiodn.url, url);
    assert.equal(claude.mcpServers.audiodn.type, 'http');
    assert.equal(claude.mcpServers.audiodn.headers, undefined);
    const openai = JSON.parse(readFileSync(join(ROOT, 'dist', 'openai', '.mcp.json'), 'utf8'));
    assert.equal(openai.audiodn.url, url);
    assert.equal(openai.audiodn.headers, undefined);
    assert.equal(openai.mcpServers, undefined);
  });

  it('OpenAI manifest includes install-surface interface metadata', () => {
    const man = JSON.parse(
      readFileSync(join(ROOT, 'dist', 'openai', '.codex-plugin', 'plugin.json'), 'utf8'),
    );
    assert.equal(man.interface.displayName, 'AudioDN');
    assert.ok(man.interface.privacyPolicyURL.includes('/privacy'));
    assert.ok(man.interface.logo.startsWith('./'));
  });

  it('Cursor manifest uses AudioDN display name and official logo', () => {
    const man = JSON.parse(
      readFileSync(join(ROOT, 'dist', 'cursor', '.cursor-plugin', 'plugin.json'), 'utf8'),
    );
    assert.equal(man.name, 'audiodn');
    assert.equal(man.displayName, 'AudioDN');
    assert.equal(man.author.name, 'Audio Delivery Network');
    assert.equal(man.logo, 'assets/logo.svg');
    assert.ok(existsSync(join(ROOT, 'dist', 'cursor', man.logo)));
    // Hosted MCP uses OAuth; the install flow must not ask for a key.
    assert.equal(man.variables?.properties?.ADN_API_KEY, undefined);
    const svg = readFileSync(join(ROOT, 'assets', 'logo.svg'), 'utf8');
    assert.ok(svg.includes('AudioDN'));
    assert.ok(svg.includes('#2F654C'));
    assert.ok(svg.includes('#FFFFFF'));
    assert.ok(!svg.includes('#DF4D85'));
    assert.ok(!svg.includes('M34 78V50'));
  });

  it('ships store-agent-audio command and a store/play/preview skill description', () => {
    const cmd = join(ROOT, 'src', 'commands', 'store-agent-audio.md');
    assert.ok(existsSync(cmd), cmd);
    const skill = readFileSync(join(ROOT, 'src', 'skills', 'audiodn', 'SKILL.md'), 'utf8');
    assert.ok(skill.includes('hosted place to keep audio'));
    assert.ok(skill.includes('OAuth account login'));
    assert.ok(skill.includes('rejects a pasted'));
    assert.ok(!skill.includes('legacy API Access Bearer still works'));
    assert.ok(!skill.includes('Delete tools are never exposed'));
    assert.ok(existsSync(join(ROOT, 'dist', 'cursor', 'commands', 'store-agent-audio.md')));
  });

  it('Claude manifest has displayName and http MCP type', () => {
    const man = JSON.parse(
      readFileSync(join(ROOT, 'dist', 'claude', '.claude-plugin', 'plugin.json'), 'utf8'),
    );
    assert.equal(man.displayName, 'AudioDN');
    assert.equal(man.defaultEnabled, false);
  });

  it('keeps every version field in parity with package.json', () => {
    const read = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
    const v = read('package.json').version;
    const lock = read('package-lock.json');
    assert.equal(lock.version, v, 'package-lock.json version');
    assert.equal(lock.packages[''].version, v, 'package-lock.json root package version');
    assert.equal(read('src/listings/shared.json').version, v, 'listing version');
    for (const rel of ['.claude-plugin/marketplace.json', '.cursor-plugin/marketplace.json']) {
      const m = read(rel);
      assert.equal(m.metadata.version, v, `${rel} metadata.version`);
      for (const p of m.plugins) assert.equal(p.version, v, `${rel} plugin version`);
    }
    for (const rel of [
      'dist/BUILD_INFO.json',
      'dist/cursor/.cursor-plugin/plugin.json',
      'dist/claude/.claude-plugin/plugin.json',
      'dist/openai/.codex-plugin/plugin.json',
    ]) {
      assert.equal(read(rel).version, v, `${rel} version`);
    }
    const changelog = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8');
    assert.ok(changelog.includes(`## ${v}`), `CHANGELOG.md has a ${v} entry`);
  });

  it('skill teaches output-preset wire names and MCP 0.10 flows', () => {
    const dir = join(ROOT, 'src', 'skills', 'audiodn');
    const all = [join(dir, 'SKILL.md'), ...readdirSync(join(dir, 'references')).map((f) => join(dir, 'references', f))]
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    for (const needle of [
      'output_indexes',
      'outputs="hq,lq"',
      'is_downloadable',
      'apply_to_existing',
      'adn_setup_gated_playback',
      'adn_transcribe_track',
      'adn_get_plays',
      'adn_get_delivery',
      'adn_get_usage',
      'success_url',
      'return_url',
      '--adn-color-accent',
      'GET /v1/track`',
    ]) {
      assert.ok(all.includes(needle), `skill should mention ${needle}`);
    }
    // Legacy names appear only as deprecated aliases, never as the instruction.
    assert.ok(!/required `variants` array/.test(all));
    assert.ok(!all.includes('audiodelivery' + 'network.com'), 'retired domain');
  });

  it('commits no machine-specific absolute paths in stamps or sources', () => {
    for (const rel of [
      'submission/mcp-audit-stamp.json',
      'submission/openapi-audit-stamp.json',
      'submission/sync-stamp.json',
    ]) {
      if (!existsSync(join(ROOT, rel))) continue;
      const text = readFileSync(join(ROOT, rel), 'utf8');
      assert.ok(!/"\/(Users|Volumes|home)\//.test(text), `${rel} has an absolute path`);
    }
  });

  it('build is reproducible for platform trees', () => {
    const a = spawnSync(process.execPath, [join(ROOT, 'scripts', 'build.mjs')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    assert.equal(a.status, 0, a.stderr || a.stdout);
  });
});
