import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  cleanupStagedClientAssets,
  stageClientPublicAssets,
} from './client-assets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteEngineDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(siteEngineDir, '..', '..');

function resolveClientsDir() {
  const raw = process.env.HALDEN_CLIENTS_DIR;
  if (raw && raw.trim().length > 0) {
    const resolved = path.resolve(raw.trim());
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Clients directory does not exist at "${resolved}".`);
    }
    return resolved;
  }
  return path.join(repoRoot, 'clients');
}

function listAvailableClients(clientsDir) {
  if (!fs.existsSync(clientsDir)) {
    return [];
  }
  return fs
    .readdirSync(clientsDir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.') && entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

function auditStaticExport(outDir, clientConfig) {
  const indexPath = path.join(outDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Static export missing index.html at "${indexPath}".`);
  }

  const forbiddenSecrets = [
    'TURNSTILE_SECRET_KEY',
    'HALDEN_LEAD_RECIPIENT_EMAIL',
    'HALDEN_LEAD_WEBHOOK_URL',
    'HALDEN_ADMIN_PASSWORD',
    'HALDEN_SESSION_SECRET',
    'CLOUDFLARE_API_TOKEN',
    'readFileSync',
    'node:fs',
  ];

  const publicEmail = clientConfig?.contact?.email?.toLowerCase();
  const leadRouting = clientConfig?.contact?.leadRouting;
  if (leadRouting?.recipientEmail && leadRouting.recipientEmail.toLowerCase() !== publicEmail) {
    forbiddenSecrets.push(leadRouting.recipientEmail);
  }
  if (Array.isArray(leadRouting?.ccEmails)) {
    for (const cc of leadRouting.ccEmails) {
      if (cc && cc.toLowerCase() !== publicEmail) {
        forbiddenSecrets.push(cc);
      }
    }
  }
  if (leadRouting?.subjectPrefix) {
    forbiddenSecrets.push(leadRouting.subjectPrefix);
  }
  if (leadRouting?.webhookUrl) {
    forbiddenSecrets.push(leadRouting.webhookUrl);
  }

  const filesToScan = [];
  const walkAll = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkAll(full);
      } else if (entry.isFile() && (entry.name.endsWith('.html') || entry.name.endsWith('.js'))) {
        filesToScan.push(full);
      }
    }
  };
  walkAll(outDir);

  for (const file of filesToScan) {
    const content = fs.readFileSync(file, 'utf8');
    for (const needle of forbiddenSecrets) {
      if (needle && content.includes(needle)) {
        throw new Error(
          `Static export security audit failed: forbidden string "${needle}" found in "${file}".`
        );
      }
    }
  }
}

function main() {
  const rawClientId = process.env.HALDEN_CLIENT_ID;
  const clientsDir = resolveClientsDir();
  const available = listAvailableClients(clientsDir);

  if (typeof rawClientId !== 'string' || rawClientId.trim().length === 0) {
    const hint = available.length > 0 ? ` Available clients: ${available.join(', ')}.` : '';
    console.error(
      `[site-engine build] Error: Missing HALDEN_CLIENT_ID. Production builds must explicitly select one client.${hint}`
    );
    process.exit(1);
  }

  const clientId = rawClientId.trim();
  const configPath = path.join(clientsDir, clientId, 'client.config.json');
  if (!fs.existsSync(configPath)) {
    const hint = available.length > 0 ? ` Available clients: ${available.join(', ')}.` : '';
    console.error(
      `[site-engine build] Error: Client configuration not found for "${clientId}" at "${configPath}".${hint}`
    );
    process.exit(1);
  }

  const clientConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const nextBin = path.join(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
  const nextBinLocal = path.join(siteEngineDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const resolvedNextBin = fs.existsSync(nextBinLocal) ? nextBinLocal : nextBin;

  const outDir = path.join(siteEngineDir, 'out');
  const nextDir = path.join(siteEngineDir, '.next');
  const isolatedOutBase = process.env.HALDEN_DIST_CLIENTS_DIR
    ? path.resolve(process.env.HALDEN_DIST_CLIENTS_DIR)
    : path.join(repoRoot, 'dist', 'clients');
  const isolatedClientOut = path.join(isolatedOutBase, clientId);

  console.log(`[site-engine build] Building client "${clientId}" from "${clientsDir}"...`);

  try {
    fs.rmSync(nextDir, { recursive: true, force: true });
    fs.rmSync(outDir, { recursive: true, force: true });

    const { stagedFiles } = stageClientPublicAssets({
      clientId,
      clientsDir,
      siteEngineDir,
    });
    if (stagedFiles.length > 0) {
      console.log(
        `[site-engine build] Staged ${stagedFiles.length} isolated asset(s) for "${clientId}".`
      );
    }

    const result = spawnSync(process.execPath, [resolvedNextBin, 'build'], {
      cwd: siteEngineDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
        HALDEN_CLIENT_ID: clientId,
        HALDEN_CLIENTS_DIR: clientsDir,
      },
    });

    if (result.status !== 0) {
      console.error(`[site-engine build] Build failed for client "${clientId}".`);
      process.exit(result.status ?? 1);
    }

    auditStaticExport(outDir, clientConfig);

    fs.rmSync(isolatedClientOut, { recursive: true, force: true });
    fs.mkdirSync(isolatedOutBase, { recursive: true });
    fs.cpSync(outDir, isolatedClientOut, { recursive: true });

    console.log(
      `[site-engine build] Built client "${clientId}" -> "${isolatedClientOut}" (and "${outDir}").`
    );
  } finally {
    cleanupStagedClientAssets(siteEngineDir);
  }
}

main();
