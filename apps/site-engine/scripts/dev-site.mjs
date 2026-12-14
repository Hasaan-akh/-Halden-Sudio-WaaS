import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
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
    return path.resolve(raw.trim());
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

function main() {
  const clientsDir = resolveClientsDir();
  const available = listAvailableClients(clientsDir);
  let clientId = process.env.HALDEN_CLIENT_ID?.trim();

  if (!clientId) {
    if (available.length === 0) {
      console.error(
        `[site-engine dev] No clients found under "${clientsDir}". Add a client configuration before starting dev mode.`
      );
      process.exit(1);
    }
    clientId = available[0];
    console.log(
      `[site-engine dev] HALDEN_CLIENT_ID not set; previewing "${clientId}". Set HALDEN_CLIENT_ID=<id> to preview another client.`
    );
  }

  stageClientPublicAssets({
    clientId,
    clientsDir,
    siteEngineDir,
  });

  const nextBinLocal = path.join(siteEngineDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const nextBinRoot = path.join(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
  const resolvedNextBin = fs.existsSync(nextBinLocal) ? nextBinLocal : nextBinRoot;

  const child = spawn(
    process.execPath,
    [resolvedNextBin, 'dev', '-H', '0.0.0.0', '-p', '3000'],
    {
      cwd: siteEngineDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        HALDEN_CLIENT_ID: clientId,
        HALDEN_CLIENTS_DIR: clientsDir,
      },
    }
  );

  const forwardSignal = (signal) => {
    child.kill(signal);
  };
  process.on('SIGINT', () => forwardSignal('SIGINT'));
  process.on('SIGTERM', () => forwardSignal('SIGTERM'));

  child.on('exit', (code) => {
    cleanupStagedClientAssets(siteEngineDir);
    process.exit(code ?? 0);
  });
}

main();
