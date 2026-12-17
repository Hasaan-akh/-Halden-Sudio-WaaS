import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function runEnsureDeps() {
  const result = spawnSync(process.execPath, [path.join(__dirname, 'ensure-deps.mjs')], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function getLatestMtimeMs(dirPath) {
  let latest = 0;
  if (!fs.existsSync(dirPath)) return latest;

  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      latest = Math.max(latest, getLatestMtimeMs(full));
    } else if (entry.isFile()) {
      latest = Math.max(latest, fs.statSync(full).mtimeMs);
    }
  }
  return latest;
}

function ensureWorkspacePackagesBuilt() {
  const tscBin = path.join(
    repoRoot,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'tsc.cmd' : 'tsc'
  );
  const packagesInOrder = ['shared-types', 'config-schema', 'core', 'industries'];
  let anyBuilt = false;

  for (const pkg of packagesInOrder) {
    const pkgDir = path.join(repoRoot, 'packages', pkg);
    const distEntry = path.join(pkgDir, 'dist', 'index.js');
    const srcMtime = Math.max(
      getLatestMtimeMs(path.join(pkgDir, 'src')),
      fs.existsSync(path.join(pkgDir, 'tsconfig.json'))
        ? fs.statSync(path.join(pkgDir, 'tsconfig.json')).mtimeMs
        : 0
    );
    const distMtime = fs.existsSync(distEntry) ? fs.statSync(distEntry).mtimeMs : 0;

    if (anyBuilt || !fs.existsSync(distEntry) || srcMtime > distMtime) {
      const res = spawnSync(tscBin, ['-p', 'tsconfig.json'], {
        cwd: pkgDir,
        stdio: 'inherit',
        shell: process.platform === 'win32',
        env: process.env,
      });
      if (res.status !== 0) {
        process.exit(res.status ?? 1);
      }
      anyBuilt = true;
    }
  }
}

function clearStaleProductionNextCache(portalDir) {
  const nextDir = path.join(portalDir, '.next');
  const prodBuildId = path.join(nextDir, 'BUILD_ID');
  if (fs.existsSync(prodBuildId)) {
    fs.rmSync(nextDir, { recursive: true, force: true });
  }
}

function main() {
  runEnsureDeps();
  ensureWorkspacePackagesBuilt();

  const portalDir = path.join(repoRoot, 'apps', 'portal');
  clearStaleProductionNextCache(portalDir);

  const nextBin = path.join(
    portalDir,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'next.cmd' : 'next'
  );
  const child = spawn(nextBin, ['dev', '-H', '0.0.0.0', '-p', '3000'], {
    cwd: portalDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  });

  const forwardSignal = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
  };
  process.on('SIGINT', () => forwardSignal('SIGINT'));
  process.on('SIGTERM', () => forwardSignal('SIGTERM'));

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main();
