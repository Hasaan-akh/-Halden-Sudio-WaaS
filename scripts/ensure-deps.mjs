import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function isWorkspaceReady() {
  const requiredPaths = [
    path.join(repoRoot, 'node_modules', '.bin', 'tsc'),
    path.join(repoRoot, 'apps', 'portal', 'node_modules', 'next', 'package.json'),
    path.join(repoRoot, 'apps', 'portal', 'node_modules', '@halden-studio', 'shared-types', 'package.json'),
    path.join(repoRoot, 'apps', 'site-engine', 'node_modules', 'next', 'package.json'),
    path.join(repoRoot, 'packages', 'config-schema', 'node_modules', 'zod', 'package.json'),
  ];
  return requiredPaths.every((target) => fs.existsSync(target));
}

function main() {
  if (isWorkspaceReady()) {
    return;
  }

  const userAgent = process.env.npm_config_user_agent ?? '';
  if (userAgent.includes('pnpm/')) {
    return;
  }

  console.log('[halden-studio] Installing workspace dependencies via pnpm...');
  const pnpmExec = path.join(repoRoot, 'scripts', 'pnpm-exec.mjs');
  const result = spawnSync(
    process.execPath,
    [pnpmExec, 'install', '--prefer-offline'],
    {
      cwd: repoRoot,
      stdio: 'inherit',
      env: process.env,
    }
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

main();
