import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const packageFiles = [
  'package.json',
  'apps/portal/package.json',
  'apps/site-engine/package.json',
  'packages/core/package.json',
  'packages/industries/package.json',
  'packages/config-schema/package.json',
  'packages/shared-types/package.json',
];

for (const file of packageFiles) {
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!parsed.name) {
    throw new Error(`Missing package name in ${file}`);
  }
}

const tsconfigFiles = [
  'tsconfig.base.json',
  'functions/tsconfig.json',
  'apps/portal/tsconfig.json',
  'apps/site-engine/tsconfig.json',
  'packages/core/tsconfig.json',
  'packages/industries/tsconfig.json',
  'packages/config-schema/tsconfig.json',
  'packages/shared-types/tsconfig.json',
];

for (const file of tsconfigFiles) {
  const fullPath = path.resolve(file);
  const readResult = ts.readConfigFile(fullPath, ts.sys.readFile);
  if (readResult.error) {
    throw new Error(ts.flattenDiagnosticMessageText(readResult.error.messageText, '\n'));
  }
  const parsed = ts.parseJsonConfigFileContent(
    readResult.config,
    ts.sys,
    path.dirname(fullPath),
    undefined,
    fullPath
  );
  const realErrors = parsed.errors.filter((error) => error.code !== 18003);
  if (realErrors.length > 0) {
    throw new Error(
      realErrors.map((error) => ts.flattenDiagnosticMessageText(error.messageText, '\n')).join('\n')
    );
  }
}

console.log('Workspace manifests and TypeScript configs validated.');
