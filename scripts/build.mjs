#!/usr/bin/env node
/**
 * Deterministically generate dist/{cursor,claude,openai} from src/.
 * No symlinks. Real file copies only.
 *
 * Platform MCP notes (verified against current docs):
 * - Cursor: remote entries use `url` (optional headers); no type required.
 * - Claude: remote entries MUST include `"type": "http"` (or streamable-http).
 * - OpenAI/Codex: `.mcp.json` is a direct server map or `{ mcp_servers: ... }`.
 */
import {
  cpSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  lstatSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DIST = process.env.ADN_PLUGIN_DIST
  ? join(ROOT, process.env.ADN_PLUGIN_DIST)
  : join(ROOT, 'dist');
const ASSETS = join(ROOT, 'assets');
const WRITE_MARKETPLACES = process.env.ADN_SKIP_MARKETPLACES !== '1';
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const shared = JSON.parse(readFileSync(join(SRC, 'listings', 'shared.json'), 'utf8'));

function loadListing(name) {
  const overlay = JSON.parse(readFileSync(join(SRC, 'listings', `${name}.json`), 'utf8'));
  const { extends: _e, ...rest } = overlay;
  return { ...shared, ...rest, version: pkg.version };
}

function emptyDir(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

function copyDir(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
}

function writeJson(path, obj) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(obj, null, 2)}\n`);
}

function copyText(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, readFileSync(from));
}

const INSTALL = {
  'Claude Code': `In Claude Code (2.1.275 or later):

\`\`\`
/plugin install audiodn --marketplace audiodn/ai-plugin
\`\`\`

Older versions: \`/plugin marketplace add audiodn/ai-plugin\`, then
\`/plugin install audiodn@audiodn-ai-plugin\`. The plugin installs disabled
because it connects a remote MCP server; enable it in \`/plugin\`.`,
  Cursor: `Install **AudioDN** from the Cursor Marketplace once listed, or locally:

\`\`\`bash
git clone https://github.com/audiodn/ai-plugin
ln -sfn "$(pwd)/ai-plugin/dist/cursor" ~/.cursor/plugins/local/audiodn
\`\`\`

Then run **Developer: Reload Window**.`,
  'OpenAI Codex': `Add the marketplace (Codex CLI 0.125.0 or later), then run \`codex\`,
open \`/plugins\`, and install **AudioDN**:

\`\`\`bash
codex plugin marketplace add audiodn/ai-plugin
\`\`\``,
};

const WORKFLOWS = [
  ['store-agent-audio', 'keep audio the agent generated or found, then play or preview it'],
  ['add-audio-upload', 'add a secure upload flow (component or custom)'],
  ['add-audio-playback', 'add playback, previews, or signed delivery'],
  ['add-gated-previews', 'preview for everyone, full track after login or purchase'],
  ['transcribe-audio', 'transcripts and timed captions'],
  ['set-up-output-presets', 'formats, quality levels, and previews for every track'],
  ['build-audio-site', 'a full upload-to-playback audio site'],
  ['audit-audiodn-integration', 'check an existing integration for key leaks and wrong flows'],
];

function pluginReadme(listing, platform) {
  const workflows = WORKFLOWS.map(([name, what]) =>
    platform === 'OpenAI Codex' ? `- ${what}` : `- \`/audiodn:${name}\` — ${what}`,
  ).join('\n');
  const workflowIntro = platform === 'OpenAI Codex'
    ? 'The `audiodn` skill covers these workflows (ask for them in plain language):'
    : 'Slash commands:';

  return `# ${listing.displayName} plugin (${platform})

${listing.description}

## Install

${INSTALL[platform]}

## What you get

- The \`audiodn\` skill: when to use AudioDN, the secure upload and playback
  sequences, output presets, gated previews, transcription, web components,
  webhooks, and a project validator.
- The hosted AudioDN MCP server (${listing.mcp.hostedUrl}): documentation tools
  with no account, and live tools (store, play, presets, keys, embeds, usage)
  after you sign in.

${workflowIntro}

${workflows}

## Sign in

The first live tool opens account.audiodelivery.net. Sign in (or start a trial),
pick an organization, and Allow. That creates a revocable API key labeled
\`MCP · …\` under Settings → API Keys; delete it to disconnect. Do not paste an
API key into the hosted server — it is rejected. Local stdio
(\`npx -y @audiodn/mcp\` with \`ADN_API_KEY\`) is the alternative.

## Security

- Server API Access keys must not appear in browser or mobile code.
- Client-side Player/Uploader keys only in documented scopes.
- Secrets from environment variables or the platform credential mechanism.

## Links

- Docs: ${listing.canonical.docs}
- OpenAPI: ${listing.canonical.openapi}
- AI guide: ${listing.canonical.forAiAgents}
- Privacy: ${listing.canonical.privacy}
- Terms: ${listing.canonical.terms}

## License

MIT — see LICENSE.
`;
}

/** Cursor remote MCP — url only; OAuth account login (no pasted API key). */
function mcpConfigCursor(listing) {
  return {
    mcpServers: {
      audiodn: {
        url: listing.mcp.hostedUrl,
      },
    },
  };
}

/**
 * Claude remote MCP — type is required.
 * Without type, Claude treats the entry as stdio and skips it.
 */
function mcpConfigClaude(listing) {
  return {
    mcpServers: {
      audiodn: {
        type: 'http',
        url: listing.mcp.hostedUrl,
      },
    },
  };
}

/**
 * OpenAI/Codex — direct server map (not mcpServers wrapper).
 * Portal submission still uses the hosted URL separately for the app/MCP review.
 */
function mcpConfigOpenai(listing) {
  return {
    audiodn: {
      url: listing.mcp.hostedUrl,
    },
  };
}

function buildCursor(listing) {
  const out = join(DIST, 'cursor');
  emptyDir(out);
  writeJson(join(out, '.cursor-plugin', 'plugin.json'), {
    name: listing.name,
    displayName: listing.displayName,
    version: listing.version,
    description: listing.description,
    author: listing.author,
    homepage: listing.homepage,
    repository: listing.repository,
    license: listing.license,
    keywords: listing.keywords,
    logo: listing.logo,
    primaryColor: listing.primaryColor || listing.brandColor,
    ...(listing.pluginVariables ? { variables: listing.pluginVariables } : {}),
  });
  copyDir(join(SRC, 'skills', 'audiodn'), join(out, 'skills', 'audiodn'));
  copyDir(join(SRC, 'commands'), join(out, 'commands'));
  copyDir(join(SRC, 'rules'), join(out, 'rules'));
  copyDir(ASSETS, join(out, 'assets'));
  writeJson(join(out, 'mcp.json'), mcpConfigCursor(listing));
  writeFileSync(join(out, 'README.md'), pluginReadme(listing, 'Cursor'));
  copyText(join(ROOT, 'LICENSE'), join(out, 'LICENSE'));
}

function buildClaude(listing) {
  const out = join(DIST, 'claude');
  emptyDir(out);
  writeJson(join(out, '.claude-plugin', 'plugin.json'), {
    name: listing.name,
    version: listing.version,
    description: listing.description,
    displayName: listing.displayName,
    author: listing.author,
    homepage: listing.homepage,
    repository: listing.repository,
    license: listing.license,
    keywords: listing.keywords,
    privacyPolicyUrl: listing.canonical.privacy,
    // External MCP — install disabled until user opts in (Claude Code >= 2.1.154)
    defaultEnabled: false,
  });
  copyDir(join(SRC, 'skills', 'audiodn'), join(out, 'skills', 'audiodn'));
  copyDir(join(SRC, 'commands'), join(out, 'commands'));
  copyDir(ASSETS, join(out, 'assets'));
  writeJson(join(out, '.mcp.json'), mcpConfigClaude(listing));
  writeFileSync(join(out, 'README.md'), pluginReadme(listing, 'Claude Code'));
  copyText(join(ROOT, 'LICENSE'), join(out, 'LICENSE'));
}

function buildOpenai(listing) {
  const out = join(DIST, 'openai');
  emptyDir(out);
  writeJson(join(out, '.codex-plugin', 'plugin.json'), {
    name: listing.name,
    version: listing.version,
    description: listing.description,
    author: {
      name: listing.author.name,
      url: listing.author.url,
    },
    homepage: listing.homepage,
    repository: listing.repository,
    license: listing.license,
    keywords: listing.keywords,
    skills: './skills/',
    mcpServers: './.mcp.json',
    interface: {
      displayName: listing.displayName,
      shortDescription: listing.shortDescription,
      longDescription: listing.longDescription,
      developerName: listing.author.name,
      category: listing.category || 'Developer Tools',
      capabilities: ['Read', 'Write'],
      websiteURL: listing.canonical.website,
      privacyPolicyURL: listing.canonical.privacy,
      termsOfServiceURL: listing.canonical.terms,
      defaultPrompt: listing.defaultPrompts,
      brandColor: listing.brandColor,
      logo: `./${listing.logoSquare || 'assets/logo-square.png'}`,
      composerIcon: `./${listing.logoSquare || 'assets/logo-square.png'}`,
    },
  });
  copyDir(join(SRC, 'skills', 'audiodn'), join(out, 'skills', 'audiodn'));
  copyDir(ASSETS, join(out, 'assets'));
  writeJson(join(out, '.mcp.json'), mcpConfigOpenai(listing));
  writeFileSync(join(out, 'README.md'), pluginReadme(listing, 'OpenAI Codex'));
  copyText(join(ROOT, 'LICENSE'), join(out, 'LICENSE'));
}

function writeRootMarketplaces(listings) {
  writeJson(join(ROOT, '.cursor-plugin', 'marketplace.json'), {
    name: 'audiodn-ai-plugin',
    owner: { name: listings.cursor.displayName },
    metadata: {
      description: `${listings.cursor.displayName} plugin for Cursor`,
      version: pkg.version,
    },
    plugins: [
      {
        name: listings.cursor.name,
        displayName: listings.cursor.displayName,
        source: 'dist/cursor',
        description: listings.cursor.description,
        version: listings.cursor.version,
        author: listings.cursor.author,
        homepage: listings.cursor.homepage,
        repository: listings.cursor.repository,
        license: listings.cursor.license,
        keywords: listings.cursor.keywords,
        logo: `dist/cursor/${listings.cursor.logo}`,
        category: listings.cursor.category,
      },
    ],
  });

  writeJson(join(ROOT, '.claude-plugin', 'marketplace.json'), {
    name: 'audiodn-ai-plugin',
    owner: { name: listings.claude.displayName },
    metadata: {
      description: `${listings.claude.displayName} plugin for Claude Code`,
      version: pkg.version,
    },
    plugins: [
      {
        name: listings.claude.name,
        source: './dist/claude',
        description: listings.claude.description,
        version: listings.claude.version,
        displayName: listings.claude.displayName,
        author: listings.claude.author,
        homepage: listings.claude.homepage,
        repository: listings.claude.repository,
        license: listings.claude.license,
        keywords: listings.claude.keywords,
        category: 'development',
        tags: listings.claude.keywords,
        defaultEnabled: false,
      },
    ],
  });

  writeJson(join(ROOT, '.agents', 'plugins', 'marketplace.json'), {
    name: 'audiodn-ai-plugin',
    interface: { displayName: listings.openai.displayName },
    plugins: [
      {
        name: listings.openai.name,
        source: {
          source: 'local',
          path: './dist/openai',
        },
        policy: {
          installation: 'AVAILABLE',
          authentication: 'ON_INSTALL',
        },
        category: listings.openai.category || 'Developer Tools',
      },
    ],
  });
}

function assertNoSymlinksSync(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = lstatSync(full);
    if (st.isSymbolicLink()) {
      throw new Error(`Symlink not allowed in dist: ${relative(ROOT, full)}`);
    }
    if (st.isDirectory()) assertNoSymlinksSync(full);
  }
}

const listings = {
  cursor: loadListing('cursor'),
  claude: loadListing('claude'),
  openai: loadListing('openai'),
};

emptyDir(DIST);
buildCursor(listings.cursor);
buildClaude(listings.claude);
buildOpenai(listings.openai);
if (WRITE_MARKETPLACES) writeRootMarketplaces(listings);
assertNoSymlinksSync(DIST);

writeFileSync(
  join(DIST, 'BUILD_INFO.json'),
  `${JSON.stringify(
    {
      version: pkg.version,
      platforms: ['cursor', 'claude', 'openai'],
    },
    null,
    2,
  )}\n`,
);

console.log(`Built dist/cursor, dist/claude, dist/openai (v${pkg.version})`);
