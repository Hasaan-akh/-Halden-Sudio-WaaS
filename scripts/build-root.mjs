import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function runNode(scriptRelPath, args = []) {
  const scriptPath = path.join(repoRoot, scriptRelPath);
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function main() {
  runNode('scripts/verify-workspace.mjs');

  runNode('scripts/pnpm-exec.mjs', [
    '--filter',
    '@halden-studio/shared-types',
    '--filter',
    '@halden-studio/config-schema',
    '--filter',
    '@halden-studio/core',
    '--filter',
    '@halden-studio/industries',
    'build',
  ]);

  runNode('scripts/clients.mjs', ['validate', '--skip-packages']);

  const clientId = process.env.HALDEN_CLIENT_ID;
  if (typeof clientId === 'string' && clientId.trim().length > 0) {
    runNode('scripts/clients.mjs', ['build', '--skip-packages']);
  } else if (process.env.CF_PAGES === '1') {
    console.error(
      '[build] Error: Running inside Cloudflare Pages (CF_PAGES=1) without HALDEN_CLIENT_ID. Set HALDEN_CLIENT_ID=<client-id> (e.g. oakridge-outdoor) in Cloudflare Pages environment variables or use "npm run build:client -- <client-id>" as the Build command.'
    );
    process.exit(1);
  } else {
    runNode('scripts/pnpm-exec.mjs', ['--filter', '@halden-studio/portal', 'build']);
    console.log(
      '[build] Shared packages, all clients validated, and @halden-studio/portal built cleanly. Set HALDEN_CLIENT_ID=<id> (or run "npm run build:client -- <id>") to export a client site.'
    );
  }
}

main();
