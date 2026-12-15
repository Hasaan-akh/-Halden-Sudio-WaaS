import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const siteEngineDir = path.join(repoRoot, 'apps', 'site-engine');

function parseCliArgs(argv) {
  const positionals = [];
  const flags = {};

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--') {
      continue;
    }
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (key === 'json' || key === 'skip-packages') {
        flags[key] = true;
      } else if (next !== undefined && !next.startsWith('--')) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = 'true';
      }
    } else {
      positionals.push(token);
    }
  }

  return { positionals, flags };
}

function resolveClientsDir(explicitDir) {
  const candidate = explicitDir ?? process.env.HALDEN_CLIENTS_DIR;
  if (candidate !== undefined) {
    const trimmed = candidate.trim();
    if (!trimmed) {
      throw new Error('Invalid clients directory: path cannot be empty.');
    }
    const resolved = path.resolve(trimmed);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Clients directory does not exist at "${resolved}".`);
    }
    return resolved;
  }
  return path.join(repoRoot, 'clients');
}

export function buildSharedPackages() {
  const pnpmExec = path.join(repoRoot, 'scripts', 'pnpm-exec.mjs');
  const result = spawnSync(
    process.execPath,
    [
      pnpmExec,
      '--filter',
      '@halden-studio/shared-types',
      '--filter',
      '@halden-studio/config-schema',
      '--filter',
      '@halden-studio/core',
      '--filter',
      '@halden-studio/industries',
      'build',
    ],
    {
      cwd: repoRoot,
      stdio: 'inherit',
    }
  );
  if (result.status !== 0) {
    throw new Error('Failed to build shared workspace packages.');
  }
}

async function loadValidators() {
  const configSchemaDist = path.join(repoRoot, 'packages', 'config-schema', 'dist', 'index.js');
  const industriesDist = path.join(repoRoot, 'packages', 'industries', 'dist', 'index.js');

  if (!fs.existsSync(configSchemaDist) || !fs.existsSync(industriesDist)) {
    buildSharedPackages();
  }

  const configSchema = await import(pathToFileURL(configSchemaDist).href);
  const industries = await import(pathToFileURL(industriesDist).href);
  return { configSchema, industries };
}

function collectLocalAssetRefs(config) {
  const refs = [];
  const checkAsset = (asset, label) => {
    if (asset && typeof asset.src === 'string' && asset.src.startsWith('/')) {
      refs.push({ src: asset.src, label });
    }
  };

  checkAsset(config.business?.logo, 'business.logo.src');
  checkAsset(config.seo?.openGraphImage, 'seo.openGraphImage.src');
  checkAsset(config.website?.sections?.hero?.backgroundImage, 'website.sections.hero.backgroundImage.src');

  if (Array.isArray(config.website?.sections?.about?.teamPhotos)) {
    config.website.sections.about.teamPhotos.forEach((photo, index) => {
      checkAsset(photo, `website.sections.about.teamPhotos[${index}].src`);
    });
  }

  if (Array.isArray(config.services)) {
    config.services.forEach((service, index) => {
      checkAsset(service.image, `services[${index}].image.src`);
    });
  }
  if (Array.isArray(config.gallery)) {
    config.gallery.forEach((item, index) => {
      checkAsset(item.image, `gallery[${index}].image.src`);
      checkAsset(item.beforeImage, `gallery[${index}].beforeImage.src`);
    });
  }

  return refs;
}

function listClientEntries(clientsDir) {
  if (!fs.existsSync(clientsDir)) {
    return [];
  }
  return fs
    .readdirSync(clientsDir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function validateSingleClient(clientId, clientsDir, validators) {
  const { configSchema, industries } = validators;
  const slugRes = configSchema.slugSchema.safeParse(clientId);
  if (!slugRes.success) {
    throw new Error(`Invalid client ID "${clientId}": must be a lowercase slug.`);
  }

  const clientDir = path.resolve(clientsDir, clientId);
  if (!clientDir.startsWith(`${path.resolve(clientsDir)}${path.sep}`)) {
    throw new Error(`Invalid path outside clients directory for "${clientId}".`);
  }

  const configPath = path.join(clientDir, 'client.config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error(`Missing client.config.json for "${clientId}" at "${configPath}".`);
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (err) {
    throw new Error(
      `Malformed JSON in "${configPath}": ${err instanceof Error ? err.message : String(err)}`
    );
  }

  const industry = parsedJson?.business?.industry;
  if (industry !== industries.US_LANDSCAPING_INDUSTRY_ID) {
    const baseCheck = configSchema.validateClientConfig(parsedJson);
    if (!baseCheck.success) {
      const details = baseCheck.issues.map((i) => `- ${i.path}: ${i.message}`).join('\n');
      throw new Error(`Invalid configuration for "${clientId}":\n${details}`);
    }
    throw new Error(
      `Unsupported industry "${String(industry)}" for "${clientId}". Supported: ${industries.US_LANDSCAPING_INDUSTRY_ID}.`
    );
  }

  const result = industries.validateLandscapingClientConfig(parsedJson);
  if (!result.success) {
    const details = result.issues.map((i) => `- ${i.path}: ${i.message}`).join('\n');
    throw new Error(`Invalid landscaping configuration for "${clientId}":\n${details}`);
  }

  if (result.data.business.id !== clientId) {
    throw new Error(
      `Directory "${clientId}" does not match business.id "${result.data.business.id}".`
    );
  }
  if (result.data.website.siteId !== clientId) {
    throw new Error(
      `Directory "${clientId}" does not match website.siteId "${result.data.website.siteId}".`
    );
  }

  const clientPublicDir = path.join(clientDir, 'public');
  const enginePublicDir = path.join(siteEngineDir, 'public');
  const assetRefs = collectLocalAssetRefs(result.data);

  for (const ref of assetRefs) {
    const rel = ref.src.replace(/^\/+/, '');
    const inClientPublic = path.resolve(clientPublicDir, rel);
    const inEnginePublic = path.resolve(enginePublicDir, rel);
    const clientContained = inClientPublic.startsWith(`${path.resolve(clientPublicDir)}${path.sep}`);
    const engineContained = inEnginePublic.startsWith(`${path.resolve(enginePublicDir)}${path.sep}`);
    const existsInClient = clientContained && fs.existsSync(inClientPublic);
    const existsInEngine = engineContained && fs.existsSync(inEnginePublic);

    if (!existsInClient && !existsInEngine) {
      throw new Error(
        `Missing local asset "${ref.src}" referenced at ${ref.label} for "${clientId}". Expected under "${clientPublicDir}".`
      );
    }
  }

  return result.data;
}

async function validateAllClients(clientsDir, validators) {
  const entries = listClientEntries(clientsDir);
  const valid = [];
  const errors = [];
  const seenBusinessIds = new Map();
  const seenSiteIds = new Map();
  const seenDomains = new Map();

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      errors.push({
        clientId: entry.name,
        message: `Unexpected non-directory file "${entry.name}" inside "${clientsDir}".`,
      });
      continue;
    }

    const clientId = entry.name;
    try {
      const config = await validateSingleClient(clientId, clientsDir, validators);

      const dupBusiness = seenBusinessIds.get(config.business.id);
      if (dupBusiness) {
        throw new Error(
          `Duplicate business.id "${config.business.id}" also declared by "${dupBusiness}".`
        );
      }
      seenBusinessIds.set(config.business.id, clientId);

      const dupSite = seenSiteIds.get(config.website.siteId);
      if (dupSite) {
        throw new Error(
          `Duplicate website.siteId "${config.website.siteId}" also declared by "${dupSite}".`
        );
      }
      seenSiteIds.set(config.website.siteId, clientId);

      const domain = config.website.primaryDomain.toLowerCase();
      const dupDomain = seenDomains.get(domain);
      if (dupDomain) {
        throw new Error(
          `Duplicate primaryDomain "${config.website.primaryDomain}" also declared by "${dupDomain}".`
        );
      }
      seenDomains.set(domain, clientId);

      valid.push({
        clientId,
        displayName: config.business.displayName,
        industry: config.business.industry,
        primaryDomain: config.website.primaryDomain,
      });
    } catch (err) {
      errors.push({
        clientId,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { valid, errors };
}

function runSiteEngineBuild(clientId, clientsDir) {
  const buildScript = path.join(siteEngineDir, 'scripts', 'build-site.mjs');
  const result = spawnSync(process.execPath, [buildScript], {
    cwd: siteEngineDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      HALDEN_CLIENT_ID: clientId,
      HALDEN_CLIENTS_DIR: clientsDir,
    },
  });
  if (result.status !== 0) {
    throw new Error(`Build failed for client "${clientId}".`);
  }
}

async function main() {
  const { positionals, flags } = parseCliArgs(process.argv.slice(2));
  const command = positionals[0];
  const explicitTarget = flags.client ?? positionals[1];
  const clientsDir = resolveClientsDir(flags['clients-dir']);

  if (!command || command === '--help' || command === 'help') {
    console.log(
      [
        'Halden Studio Multi-Client CLI',
        'Usage:',
        '  node scripts/clients.mjs list [--clients-dir <dir>] [--json]',
        '  node scripts/clients.mjs validate [<client-id>] [--clients-dir <dir>]',
        '  node scripts/clients.mjs validate-one [<client-id>] [--clients-dir <dir>]',
        '  node scripts/clients.mjs build [<client-id>] [--clients-dir <dir>] [--skip-packages]',
        '  node scripts/clients.mjs build-all [--clients-dir <dir>] [--skip-packages]',
      ].join('\n')
    );
    process.exit(command ? 0 : 1);
  }

  if (!flags['skip-packages'] && (command === 'validate' || command === 'validate-one' || command === 'build' || command === 'build-all')) {
    buildSharedPackages();
  }

  const validators = await loadValidators();

  if (command === 'list') {
    const report = await validateAllClients(clientsDir, validators);
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`Clients directory: ${clientsDir}`);
      for (const client of report.valid) {
        console.log(`- ${client.clientId} (${client.industry}) — ${client.displayName} [${client.primaryDomain}]`);
      }
      if (report.errors.length > 0) {
        console.error('Invalid entries:');
        for (const err of report.errors) {
          console.error(`- ${err.clientId}: ${err.message}`);
        }
        process.exit(1);
      }
    }
    return;
  }

  if (command === 'validate-one') {
    const clientId = explicitTarget ?? process.env.HALDEN_CLIENT_ID;
    if (!clientId || !clientId.trim()) {
      console.error('Missing client ID. Pass <client-id> or set HALDEN_CLIENT_ID.');
      process.exit(1);
    }
    const config = await validateSingleClient(clientId.trim(), clientsDir, validators);
    console.log(
      `Validated client "${config.business.id}" (${config.business.industry}) — ${config.business.displayName}.`
    );
    return;
  }

  if (command === 'validate') {
    if (explicitTarget) {
      const config = await validateSingleClient(explicitTarget.trim(), clientsDir, validators);
      console.log(
        `Validated client "${config.business.id}" (${config.business.industry}) — ${config.business.displayName}.`
      );
      return;
    }

    const report = await validateAllClients(clientsDir, validators);
    if (report.valid.length === 0 && report.errors.length === 0) {
      console.error(`No clients found under "${clientsDir}".`);
      process.exit(1);
    }
    for (const client of report.valid) {
      console.log(`✓ Validated "${client.clientId}" (${client.industry}) [${client.primaryDomain}]`);
    }
    if (report.errors.length > 0) {
      for (const err of report.errors) {
        console.error(`✗ "${err.clientId}": ${err.message}`);
      }
      process.exit(1);
    }
    console.log(`All ${report.valid.length} client configuration(s) validated cleanly.`);
    return;
  }

  if (command === 'build') {
    const clientId = explicitTarget ?? process.env.HALDEN_CLIENT_ID;
    if (!clientId || !clientId.trim()) {
      console.error(
        'Missing HALDEN_CLIENT_ID. Specify a client ID via HALDEN_CLIENT_ID=<id> or --client <id>.'
      );
      process.exit(1);
    }
    const trimmedId = clientId.trim();
    await validateSingleClient(trimmedId, clientsDir, validators);
    runSiteEngineBuild(trimmedId, clientsDir);
    return;
  }

  if (command === 'build-all') {
    const report = await validateAllClients(clientsDir, validators);
    if (report.errors.length > 0) {
      for (const err of report.errors) {
        console.error(`✗ "${err.clientId}": ${err.message}`);
      }
      process.exit(1);
    }
    if (report.valid.length === 0) {
      console.error(`No valid clients found under "${clientsDir}".`);
      process.exit(1);
    }

    for (const client of report.valid) {
      console.log(`\n=== Building client "${client.clientId}" ===`);
      runSiteEngineBuild(client.clientId, clientsDir);
    }
    console.log(
      `\nBuilt ${report.valid.length} isolated client(s): ${report.valid.map((c) => c.clientId).join(', ')}.`
    );
    return;
  }

  console.error(`Unknown subcommand "${command}".`);
  process.exit(1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
