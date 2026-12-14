import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const result = spawnSync('corepack', ['pnpm', ...args], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    COREPACK_ENABLE_DOWNLOAD_PROMPT: '0',
  },
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
