import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const portalDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(portalDir, '..', '..');

const localNextBin = path.join(portalDir, 'node_modules', 'next', 'dist', 'bin', 'next');
const rootNextBin = path.join(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
const resolvedNextBin = fs.existsSync(localNextBin) ? localNextBin : rootNextBin;

const result = spawnSync(process.execPath, [resolvedNextBin, 'build'], {
  cwd: portalDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    NEXT_TELEMETRY_DISABLED: '1',
  },
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
