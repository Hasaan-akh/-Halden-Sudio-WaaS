import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function ensureRequiredDistArtifacts() {
  const requiredFiles = [
    path.join(repoRoot, 'packages', 'shared-types', 'dist', 'index.d.ts'),
    path.join(repoRoot, 'packages', 'config-schema', 'dist', 'index.js'),
    path.join(repoRoot, 'packages', 'config-schema', 'dist', 'index.d.ts'),
  ];

  for (const file of requiredFiles) {
    if (!fs.existsSync(file)) {
      throw new Error(
        `Missing compiled workspace artifact "${path.relative(repoRoot, file)}". Build shared workspace packages before verifying Cloudflare Pages Functions.`
      );
    }
  }
}

function assertCleanFunctionsDir() {
  const duplicateJs = path.join(repoRoot, 'functions', 'api', 'leads.js');
  if (fs.existsSync(duplicateJs)) {
    throw new Error(
      'Duplicate "functions/api/leads.js" detected alongside "functions/api/leads.ts". Keep only leads.ts.'
    );
  }

  const canonicalTs = path.join(repoRoot, 'functions', 'api', 'leads.ts');
  if (!fs.existsSync(canonicalTs)) {
    throw new Error('Missing canonical root Pages Function at "functions/api/leads.ts".');
  }
}

async function verifyBundledWorker(bundlePath) {
  const source = fs.readFileSync(bundlePath, 'utf8');
  if (source.trim().length === 0) {
    throw new Error(`Compiled Pages Functions bundle is empty at "${bundlePath}".`);
  }

  for (const forbidden of [
    'node:fs',
    'from "zod"',
    "from 'zod'",
    'from "@halden-studio/config-schema"',
    "from '@halden-studio/config-schema'",
  ]) {
    if (source.includes(forbidden)) {
      throw new Error(
        `Compiled Pages Functions bundle still contains unresolved/forbidden reference "${forbidden}".`
      );
    }
  }

  const mod = await import(pathToFileURL(bundlePath).href);
  const worker = mod.default;
  if (!worker || typeof worker.fetch !== 'function') {
    throw new Error('Compiled Pages Functions bundle does not export a default Module Worker fetch handler.');
  }

  const ctx = {
    waitUntil() {},
    passThroughOnException() {},
  };

  // 1. Invalid JSON body returns 400
  const invalidJsonRes = await worker.fetch(
    new Request('https://oakridgeoutdoor.example/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    }),
    {},
    ctx
  );
  assert.equal(invalidJsonRes.status, 400);

  // 2. Invalid Zod lead payload returns 400 with validation issues
  const invalidLeadRes = await worker.fetch(
    new Request('https://oakridgeoutdoor.example/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'J' }),
    }),
    {},
    ctx
  );
  assert.equal(invalidLeadRes.status, 400);
  const invalidLeadBody = await invalidLeadRes.json();
  assert.equal(invalidLeadBody.ok, false);
  assert.ok(Array.isArray(invalidLeadBody.issues) && invalidLeadBody.issues.length > 0);

  // 3. Valid lead without recipient routing returns 503
  const validLead = {
    siteId: 'oakridge-outdoor',
    name: 'Jordan Avery',
    phone: '(919) 555-0199',
    email: 'jordan@example.com',
    projectType: 'Paver Patio or Retaining Wall',
    propertySize: 'Medium Lot (1/4 to 1/2 Acre)',
    propertyAddress: '27609',
  };

  const missingRoutingRes = await worker.fetch(
    new Request('https://oakridgeoutdoor.example/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validLead),
    }),
    {},
    ctx
  );
  assert.equal(missingRoutingRes.status, 503);

  // 4. Valid lead with recipient email configured returns 200
  const okRes = await worker.fetch(
    new Request('https://oakridgeoutdoor.example/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validLead),
    }),
    {
      HALDEN_LEAD_RECIPIENT_EMAIL: 'estimates@oakridgeoutdoor.example',
      HALDEN_LEAD_SUBJECT_PREFIX: '[Oakridge Estimate]',
    },
    ctx
  );
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.ok, true);
  assert.equal(okBody.emailStatus, 'unconfigured');
  assert.equal(
    okBody.subject,
    '[Oakridge Estimate] Paver Patio or Retaining Wall — Jordan Avery'
  );
}

async function main() {
  assertCleanFunctionsDir();
  ensureRequiredDistArtifacts();

  const tempOut = fs.mkdtempSync(path.join(os.tmpdir(), 'halden-cf-functions-'));
  try {
    const buildResult = spawnSync(
      'npx',
      ['--yes', 'wrangler@3', 'pages', 'functions', 'build', 'functions', '--outdir', tempOut],
      {
        cwd: repoRoot,
        stdio: 'inherit',
        shell: process.platform === 'win32',
        env: {
          ...process.env,
          WRANGLER_SEND_METRICS: 'false',
        },
      }
    );

    if (buildResult.status !== 0) {
      throw new Error('Wrangler failed to compile Cloudflare Pages Functions.');
    }

    const bundlePath = path.join(tempOut, 'index.js');
    if (!fs.existsSync(bundlePath)) {
      throw new Error(`Expected compiled Pages Functions output at "${bundlePath}".`);
    }

    await verifyBundledWorker(bundlePath);
    console.log(
      `[functions:verify] Compiled and verified Cloudflare Pages Functions bundle (${fs.statSync(bundlePath).size} bytes).`
    );
  } finally {
    fs.rmSync(tempOut, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
