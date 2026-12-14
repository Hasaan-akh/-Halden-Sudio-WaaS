import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const env = {
  ...process.env,
  COREPACK_ENABLE_DOWNLOAD_PROMPT: '0',
};

let result = spawnSync('corepack', ['pnpm', ...args], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env,
});

if (result.error && 'code' in result.error && result.error.code === 'ENOENT') {
  result = spawnSync('pnpm', args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env,
  });
}

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);

