import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  validateSupportedClientConfig,
  type AnyClientConfig,
} from '@halden-studio/industries';
import type { ClientAdminMetadata } from '@halden-studio/shared-types';
import {
  assertValidClientSlug,
  resolveRepoRoot,
  type PortalClientBundle,
  type PortalStorageAdapter,
} from './storage';

export interface ClientValidationReport {
  clientId: string;
  valid: boolean;
  issues: Array<{ path: string; message: string }>;
  assetWarnings: string[];
  routes: string[];
  structureMode: 'single-page' | 'multi-page';
  leadHandlingMode: string;
}

export interface ClientBuildResult {
  clientId: string;
  outputDir: string;
  generatedFiles: string[];
  admin: ClientAdminMetadata;
  log: string;
}

export interface ClientDeployResult {
  deployed: boolean;
  code: 'DEPLOYED' | 'APPROVAL_REQUIRED' | 'BUILD_REQUIRED' | 'CLOUDFLARE_CREDENTIALS_MISSING' | 'DEPLOY_FAILED';
  message: string;
  deployUrl?: string;
  artifactPath: string;
  admin: ClientAdminMetadata;
  log: string;
}

export function resolveExpectedPreviewRoutes(config: AnyClientConfig): string[] {
  if (config.website.structure?.mode !== 'multi-page') {
    return ['/'];
  }

  const routes: string[] = [];
  let servicesPath = '/services';
  let servicesEnabled = false;

  for (const page of config.website.structure.pages) {
    if (!page.enabled) continue;
    if (page.key === 'projects' && !config.website.features.enableGallery) continue;
    if (page.key === 'reviews' && !config.website.features.enableTestimonials) continue;
    routes.push(page.path);
    if (page.key === 'services') {
      servicesEnabled = true;
      servicesPath = page.path === '/' ? '/services' : page.path;
    }
  }

  if (servicesEnabled && config.website.structure.generateServiceDetailPages !== false) {
    for (const service of config.services) {
      routes.push(`${servicesPath}/${service.id}`);
    }
  }

  return routes.length > 0 ? routes : ['/'];
}

function collectLocalAssetPaths(config: AnyClientConfig): string[] {
  const paths: string[] = [];
  const push = (src?: string) => {
    if (src && src.startsWith('/')) {
      paths.push(src);
    }
  };
  push(config.business.logo?.src);
  push(config.seo.openGraphImage?.src);
  push(config.website.sections.hero?.backgroundImage?.src);
  config.website.sections.about?.teamPhotos?.forEach((p) => push(p.src));
  config.website.sections.customBlocks?.forEach((b) => push(b.image?.src));
  config.services.forEach((s) => push(s.image?.src));
  config.gallery.forEach((g) => {
    push(g.image.src);
    push(g.beforeImage?.src);
  });
  return paths;
}

export async function validateClientBundle(
  bundle: PortalClientBundle,
  storage: PortalStorageAdapter
): Promise<ClientValidationReport> {
  const validation = validateSupportedClientConfig(bundle.config);
  const issues = [...validation.issues];
  const assetWarnings: string[] = [];

  if (bundle.config.business.id !== bundle.clientId) {
    issues.push({
      code: 'custom',
      path: 'business.id',
      message: `business.id "${bundle.config.business.id}" does not match client ID "${bundle.clientId}".`,
    });
  }
  if (bundle.config.website.siteId !== bundle.clientId) {
    issues.push({
      code: 'custom',
      path: 'website.siteId',
      message: `website.siteId "${bundle.config.website.siteId}" does not match client ID "${bundle.clientId}".`,
    });
  }

  const allExisting = await storage.listClients();
  for (const other of allExisting) {
    if (other.clientId === bundle.clientId) continue;
    if (
      other.config.website.primaryDomain.toLowerCase() ===
      bundle.config.website.primaryDomain.toLowerCase()
    ) {
      issues.push({
        code: 'custom',
        path: 'website.primaryDomain',
        message: `Primary domain "${bundle.config.website.primaryDomain}" is already used by "${other.clientId}".`,
      });
    }
  }

  const knownUrls = new Set(bundle.assets.map((asset) => asset.publicUrl));
  for (const localRef of collectLocalAssetPaths(bundle.config)) {
    if (!knownUrls.has(localRef)) {
      assetWarnings.push(`Referenced local asset "${localRef}" was not found in "${bundle.clientId}" storage.`);
    }
  }

  return {
    clientId: bundle.clientId,
    valid: issues.length === 0 && assetWarnings.length === 0,
    issues,
    assetWarnings,
    routes: resolveExpectedPreviewRoutes(bundle.config),
    structureMode: bundle.config.website.structure?.mode ?? 'single-page',
    leadHandlingMode: bundle.config.contact.leadHandling?.mode ?? 'email',
  };
}

function listExportedFiles(rootDir: string, base = rootDir): string[] {
  if (!fs.existsSync(rootDir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listExportedFiles(full, base));
    } else if (entry.isFile() && (entry.name.endsWith('.html') || entry.name === 'sitemap.xml' || entry.name === 'robots.txt')) {
      out.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return out.sort((a, b) => a.localeCompare(b));
}

export async function buildClientStaticExport(
  clientId: string,
  storage: PortalStorageAdapter,
  options: { clientsDir?: string; distClientsDir?: string } = {}
): Promise<ClientBuildResult> {
  const slug = assertValidClientSlug(clientId);
  const bundle = await storage.getClient(slug);
  if (!bundle) {
    throw new Error(`Client "${slug}" not found.`);
  }

  const report = await validateClientBundle(bundle, storage);
  if (!report.valid) {
    const details = [
      ...report.issues.map((i) => `${i.path}: ${i.message}`),
      ...report.assetWarnings,
    ].join('; ');
    await storage.updateAdminMetadata(slug, {
      deploymentStatus: 'failed',
      lastError: `Validation failed before build: ${details}`,
    });
    throw new Error(`Validation failed before build: ${details}`);
  }

  const repoRoot = resolveRepoRoot();
  const resolvedClientsDir = options.clientsDir
    ? path.resolve(options.clientsDir)
    : process.env.HALDEN_CLIENTS_DIR
      ? path.resolve(process.env.HALDEN_CLIENTS_DIR)
      : path.join(repoRoot, 'clients');
  const distClientsDir = options.distClientsDir
    ? path.resolve(options.distClientsDir)
    : path.join(repoRoot, 'dist', 'clients');
  const outputDir = path.join(distClientsDir, slug);

  const diskConfigExists = fs.existsSync(
    path.join(resolvedClientsDir, slug, 'client.config.json')
  );
  const needsStorageStaging =
    storage.backendName !== 'local-workspace' || !diskConfigExists;

  let effectiveClientsDir = resolvedClientsDir;
  let tempStageDir: string | null = null;

  try {
    if (needsStorageStaging) {
      tempStageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'halden-build-stage-'));
      const stageClientDir = path.join(tempStageDir, slug);
      fs.mkdirSync(stageClientDir, { recursive: true });
      fs.writeFileSync(
        path.join(stageClientDir, 'client.config.json'),
        `${JSON.stringify(bundle.config, null, 2)}\n`,
        'utf8'
      );

      for (const asset of bundle.assets) {
        const keyRelative = asset.storageKey.startsWith(`${slug}/`)
          ? asset.storageKey.slice(slug.length + 1)
          : asset.publicUrl.replace(/^\/images\//, '');
        const segments = keyRelative.split('/').filter(Boolean);
        if (segments.length === 0) continue;

        const loaded = await storage.readAsset(slug, segments);
        if (!loaded) continue;

        const publicRel = asset.publicUrl.replace(/^\/+/, '');
        const destPath = path.resolve(stageClientDir, 'public', publicRel);
        const stagePublicRoot = path.resolve(stageClientDir, 'public');
        if (!destPath.startsWith(`${stagePublicRoot}${path.sep}`)) {
          continue;
        }
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.writeFileSync(destPath, loaded.bytes);
      }

      effectiveClientsDir = tempStageDir;
    }

    const clientsScript = path.join(repoRoot, 'scripts', 'clients.mjs');
    const result = spawnSync(
      process.execPath,
      [
        clientsScript,
        'build',
        '--client',
        slug,
        '--clients-dir',
        effectiveClientsDir,
        '--skip-packages',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          HALDEN_CLIENT_ID: slug,
          HALDEN_CLIENTS_DIR: effectiveClientsDir,
          HALDEN_DIST_CLIENTS_DIR: distClientsDir,
        },
      }
    );

    const combinedLog = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();

  if (result.status !== 0) {
    const admin = await storage.updateAdminMetadata(slug, {
      deploymentStatus: 'failed',
      lastError: combinedLog.slice(-1000) || `Build exited with status ${result.status ?? 1}.`,
      lastDeployLog: combinedLog.slice(-4000),
    });
    throw new Error(admin.lastError || `Static build failed for "${slug}".`);
  }

  const generatedFiles = listExportedFiles(outputDir);
  const admin = await storage.updateAdminMetadata(slug, {
    deploymentStatus: 'built',
    lastBuildAt: new Date().toISOString(),
    lastBuildOutputDir: outputDir,
    lastError: undefined,
    lastDeployLog: combinedLog.slice(-4000),
  });

    return {
      clientId: slug,
      outputDir,
      generatedFiles,
      admin,
      log: combinedLog,
    };
  } finally {
    if (tempStageDir && fs.existsSync(tempStageDir)) {
      fs.rmSync(tempStageDir, { recursive: true, force: true });
    }
  }
}

export async function deployClientToCloudflare(
  clientId: string,
  approvalConfirmed: boolean,
  storage: PortalStorageAdapter,
  env: Record<string, string | undefined> = process.env
): Promise<ClientDeployResult> {
  const slug = assertValidClientSlug(clientId);
  const bundle = await storage.getClient(slug);
  if (!bundle) {
    throw new Error(`Client "${slug}" not found.`);
  }

  const repoRoot = resolveRepoRoot();
  const artifactPath =
    bundle.admin.lastBuildOutputDir ?? path.join(repoRoot, 'dist', 'clients', slug);

  if (!approvalConfirmed) {
    return {
      deployed: false,
      code: 'APPROVAL_REQUIRED',
      message:
        'Explicit administrator approval is required before deploying a client website.',
      artifactPath,
      admin: bundle.admin,
      log: 'Deployment blocked: administrator approval checkbox was not confirmed.',
    };
  }

  if (!fs.existsSync(path.join(artifactPath, 'index.html'))) {
    return {
      deployed: false,
      code: 'BUILD_REQUIRED',
      message:
        'No built static export exists yet for this client. Run Build Static Export and preview the output before deploying.',
      artifactPath,
      admin: bundle.admin,
      log: `Missing static artifact at ${artifactPath}/index.html.`,
    };
  }

  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim();
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  if (!apiToken || !accountId) {
    const msg =
      'Cloudflare credentials (CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID) are not configured in this environment. The static export is built and ready at ' +
      artifactPath +
      '.';
    const updated = await storage.updateAdminMetadata(slug, {
      lastDeployLog: msg,
    });
    return {
      deployed: false,
      code: 'CLOUDFLARE_CREDENTIALS_MISSING',
      message: msg,
      artifactPath,
      admin: updated,
      log: msg,
    };
  }

  const projectName = bundle.admin.cloudflareProjectName || slug;
  const deployCmd = spawnSync(
    'npx',
    [
      '--yes',
      'wrangler',
      'pages',
      'deploy',
      artifactPath,
      '--project-name',
      projectName,
    ],
    {
      cwd: repoRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        ...env,
        CLOUDFLARE_API_TOKEN: apiToken,
        CLOUDFLARE_ACCOUNT_ID: accountId,
      },
    }
  );

  const deployLog = [deployCmd.stdout, deployCmd.stderr].filter(Boolean).join('\n').trim();

  if (deployCmd.status !== 0) {
    const failedMeta = await storage.updateAdminMetadata(slug, {
      deploymentStatus: 'failed',
      lastError: deployLog.slice(-1000) || 'Wrangler Pages deploy failed.',
      lastDeployLog: deployLog.slice(-4000),
    });
    return {
      deployed: false,
      code: 'DEPLOY_FAILED',
      message: failedMeta.lastError || 'Cloudflare Pages deployment failed.',
      artifactPath,
      admin: failedMeta,
      log: deployLog,
    };
  }

  const urlMatch = /https:\/\/[a-z0-9.-]+\.pages\.dev[^\s]*/i.exec(deployLog);
  const deployUrl = urlMatch?.[0];
  const deployedMeta = await storage.updateAdminMetadata(slug, {
    deploymentStatus: 'deployed',
    lastDeployAt: new Date().toISOString(),
    lastDeployUrl: deployUrl ?? bundle.admin.lastDeployUrl,
    lastError: undefined,
    lastDeployLog: deployLog.slice(-4000),
  });

  return {
    deployed: true,
    code: 'DEPLOYED',
    message: deployUrl
      ? `Deployed "${slug}" to ${deployUrl}.`
      : `Deployed "${slug}" to Cloudflare Pages project "${projectName}".`,
    deployUrl,
    artifactPath,
    admin: deployedMeta,
    log: deployLog,
  };
}
