import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import {
  generateLandscapingClientConfig,
  type LandscapingOnboardingInput,
} from '@halden-studio/industries';
import {
  handleAuthClaim,
  handleAuthLogin,
  handleAuthStatus,
  handleCreateClient,
  handleDeleteAsset,
  handleDeployClient,
  handleGetClient,
  handleListClients,
  handleReadAsset,
  handleUpdateClient,
  handleUploadAsset,
} from '../lib/api-handlers.js';
import {
  deployClientToCloudflare,
  resolveExpectedPreviewRoutes,
  validateClientBundle,
} from '../lib/deployer.js';
import {
  assignAssetToSlotInConfig,
  describeAssetUsage,
} from '../lib/asset-refs.js';
import {
  resolvePreviewRoute,
  rewriteAssetSrcForPreview,
  rewriteNavigationForPreview,
} from '../lib/preview.js';
import {
  CloudflareR2KvStorageAdapter,
  LocalWorkspaceStorageAdapter,
  type KvNamespaceLike,
  type R2BucketLike,
} from '../lib/storage.js';

const tempDirs: string[] = [];

function makeTempStorage(): {
  rootDir: string;
  clientsDir: string;
  portalDataDir: string;
  storage: LocalWorkspaceStorageAdapter;
} {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'halden-portal-test-'));
  const clientsDir = path.join(rootDir, 'clients');
  const portalDataDir = path.join(rootDir, 'portal-data');
  fs.mkdirSync(clientsDir, { recursive: true });
  fs.mkdirSync(portalDataDir, { recursive: true });
  tempDirs.push(rootDir);
  return {
    rootDir,
    clientsDir,
    portalDataDir,
    storage: new LocalWorkspaceStorageAdapter({ clientsDir, portalDataDir }),
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function createValidPngBytes(): Uint8Array {
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);
}

function makeSampleOnboarding(
  overrides: Partial<LandscapingOnboardingInput> = {}
): LandscapingOnboardingInput {
  return {
    clientId: 'meadowbrook-lawn',
    businessName: 'Meadowbrook Lawn Care',
    legalName: 'Meadowbrook Lawn Care LLC',
    tagline: 'Reliable turf & landscape maintenance',
    description:
      'Family-owned lawn care and residential landscaping team serving Oak Creek homeowners.',
    address: {
      city: 'Oak Creek',
      state: 'WI',
      country: 'US',
    },
    phone: '(414) 555-0182',
    email: 'hello@meadowbrooklawn.example',
    leadHandling: {
      mode: 'whatsapp',
      whatsappNumber: '+14145550182',
    },
    structureMode: 'multi-page',
    primaryDomain: 'meadowbrooklawn.example',
    services: [
      {
        id: 'weekly-lawn-maintenance',
        title: 'Weekly Lawn Maintenance',
        shortDescription: 'Scheduled mowing, edging, and seasonal cleanup for residential lawns.',
        fullDescription:
          'Consistent weekly mowing, string trimming, walkway edging, and grass clipping cleanup.',
        highlights: ['Consistent cut height', 'Edged walkways'],
        featured: true,
      },
      {
        id: 'mulch-bed-detailing',
        title: 'Mulch & Bed Detailing',
        shortDescription: 'Fresh hardwood mulch installation, weeding, and clean bed edging.',
        fullDescription:
          'Complete bed weed clearing, crisp spade edging, and hardwood bark mulch installation.',
        highlights: ['Triple-shredded bark mulch', 'Clean spade edge'],
      },
    ],
    serviceAreas: [
      { id: 'oak-creek', name: 'Oak Creek', stateOrRegion: 'WI', isPrimary: true },
      { id: 'franklin', name: 'Franklin', stateOrRegion: 'WI' },
    ],
    features: {
      enableLeadForm: true,
      enableTestimonials: false,
      enableGallery: false,
    },
    ...overrides,
  };
}

function extractCookieValue(setCookieHeader: string | null): string {
  assert.ok(setCookieHeader, 'Expected Set-Cookie header');
  const firstPart = setCookieHeader.split(';')[0] ?? '';
  return firstPart;
}

class MemoryKvNamespace implements KvNamespaceLike {
  private readonly store = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async list(options?: { prefix?: string }): Promise<{ keys: Array<{ name: string }> }> {
    const prefix = options?.prefix ?? '';
    return {
      keys: [...this.store.keys()]
        .filter((name) => name.startsWith(prefix))
        .sort()
        .map((name) => ({ name })),
    };
  }
}

class MemoryR2Bucket implements R2BucketLike {
  private readonly objects = new Map<
    string,
    { bytes: Uint8Array; contentType?: string }
  >();

  async get(key: string) {
    const entry = this.objects.get(key);
    if (!entry) return null;
    return {
      httpMetadata: { contentType: entry.contentType },
      async arrayBuffer() {
        return entry.bytes.buffer.slice(
          entry.bytes.byteOffset,
          entry.bytes.byteOffset + entry.bytes.byteLength
        ) as ArrayBuffer;
      },
    };
  }

  async put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ) {
    const bytes = value instanceof Uint8Array ? new Uint8Array(value) : new Uint8Array(value);
    this.objects.set(key, { bytes, contentType: options?.httpMetadata?.contentType });
  }

  async delete(key: string) {
    this.objects.delete(key);
  }
}

describe('Halden Portal auth, client onboarding, asset isolation & deploy controls', () => {
  it('enforces auth across admin APIs and supports atomic first-run claim & CSRF protection', async () => {
    const { storage } = makeTempStorage();
    const env: Record<string, string | undefined> = {};

    const unauthStatus = await handleAuthStatus(
      new Request('http://localhost:3000/api/admin/auth/status'),
      { storage, env }
    );
    assert.equal(unauthStatus.status, 200);
    assert.deepEqual(await unauthStatus.json(), {
      mode: 'unclaimed',
      needsClaim: true,
      authenticated: false,
    });

    const blockedClients = await handleListClients(
      new Request('http://localhost:3000/api/admin/clients'),
      { storage, env }
    );
    assert.equal(blockedClients.status, 401);

    const blockedDeploy = await handleDeployClient(
      new Request('http://localhost:3000/api/admin/clients/oakridge-outdoor/deploy', {
        method: 'POST',
        body: JSON.stringify({ approved: true }),
      }),
      'oakridge-outdoor',
      { storage, env }
    );
    assert.equal(blockedDeploy.status, 401);

    const blockedAssetRead = await handleReadAsset(
      new Request('http://localhost:3000/api/assets/oakridge-outdoor/logo/test.png'),
      'oakridge-outdoor',
      ['logo', 'test.png'],
      { storage, env }
    );
    assert.equal(blockedAssetRead.status, 401);

    // Atomic first-run claim
    const claimRes = await handleAuthClaim(
      new Request('http://localhost:3000/api/admin/auth/claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ password: 'halden-admin-passphrase-1' }),
      }),
      { storage, env }
    );
    assert.equal(claimRes.status, 201);
    const cookie = extractCookieValue(claimRes.headers.get('set-cookie'));

    // Second claim attempt must fail with 409
    const secondClaim = await handleAuthClaim(
      new Request('http://localhost:3000/api/admin/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ password: 'another-passphrase-2' }),
      }),
      { storage, env }
    );
    assert.equal(secondClaim.status, 409);

    // Wrong password rejected
    const badLogin = await handleAuthLogin(
      new Request('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ password: 'wrong-password-123' }),
      }),
      { storage, env }
    );
    assert.equal(badLogin.status, 401);

    // Valid login succeeds
    const goodLogin = await handleAuthLogin(
      new Request('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ password: 'halden-admin-passphrase-1' }),
      }),
      { storage, env }
    );
    assert.equal(goodLogin.status, 200);

    // Authenticated list passes
    const authedList = await handleListClients(
      new Request('http://localhost:3000/api/admin/clients', {
        headers: { cookie },
      }),
      { storage, env }
    );
    assert.equal(authedList.status, 200);

    // Cross-origin cookie mutation is rejected with 403 CSRF guard
    const csrfBlocked = await handleCreateClient(
      new Request('http://localhost:3000/api/admin/clients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          host: 'localhost:3000',
          origin: 'https://attacker.example',
          cookie,
        },
        body: JSON.stringify({ onboarding: makeSampleOnboarding() }),
      }),
      { storage, env }
    );
    assert.equal(csrfBlocked.status, 403);
  });

  it('creates, validates, prevents duplicate IDs/domains, and updates clients', async () => {
    const { storage } = makeTempStorage();
    const env = {
      HALDEN_ADMIN_PASSWORD: 'test-admin-passphrase',
      HALDEN_SESSION_SECRET: 'test-session-signing-secret-value',
    };

    const loginRes = await handleAuthLogin(
      new Request('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ password: 'test-admin-passphrase' }),
      }),
      { storage, env }
    );
    const cookie = extractCookieValue(loginRes.headers.get('set-cookie'));

    // Create WhatsApp multi-page client via onboarding generator
    const createRes = await handleCreateClient(
      new Request('http://localhost:3000/api/admin/clients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          host: 'localhost:3000',
          cookie,
        },
        body: JSON.stringify({
          onboarding: makeSampleOnboarding(),
          packageTier: 'growth',
          paymentStatus: 'paid',
        }),
      }),
      { storage, env }
    );
    assert.equal(createRes.status, 201);
    const createdJson = (await createRes.json()) as {
      client: {
        clientId: string;
        config: ReturnType<typeof generateLandscapingClientConfig>;
        admin: { packageTier: string; paymentStatus: string; deploymentStatus: string };
        previewRoutes: string[];
      };
    };
    assert.equal(createdJson.client.clientId, 'meadowbrook-lawn');
    assert.equal(createdJson.client.config.contact.leadHandling?.mode, 'whatsapp');
    assert.equal(createdJson.client.config.website.structure?.mode, 'multi-page');
    assert.equal(createdJson.client.admin.packageTier, 'growth');
    assert.equal(createdJson.client.admin.paymentStatus, 'paid');
    assert.ok(createdJson.client.previewRoutes.includes('/services/weekly-lawn-maintenance'));

    // Reject duplicate client ID (409)
    const dupIdRes = await handleCreateClient(
      new Request('http://localhost:3000/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000', cookie },
        body: JSON.stringify({
          onboarding: makeSampleOnboarding({ primaryDomain: 'other-domain.example' }),
        }),
      }),
      { storage, env }
    );
    assert.equal(dupIdRes.status, 409);

    // Reject duplicate primary domain across clients (409)
    const dupDomainRes = await handleCreateClient(
      new Request('http://localhost:3000/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000', cookie },
        body: JSON.stringify({
          onboarding: makeSampleOnboarding({ clientId: 'second-landscaper' }),
        }),
      }),
      { storage, env }
    );
    assert.equal(dupDomainRes.status, 409);

    // Reject invalid onboarding input (missing whatsapp number in whatsapp mode)
    const invalidRes = await handleCreateClient(
      new Request('http://localhost:3000/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000', cookie },
        body: JSON.stringify({
          onboarding: makeSampleOnboarding({
            clientId: 'bad-whatsapp-client',
            primaryDomain: 'bad-whatsapp.example',
            leadHandling: { mode: 'whatsapp', whatsappNumber: '' },
          }),
        }),
      }),
      { storage, env }
    );
    assert.equal(invalidRes.status, 400);

    // Update client config & billing status
    const updatedConfig = {
      ...createdJson.client.config,
      business: {
        ...createdJson.client.config.business,
        tagline: 'Updated residential care',
      },
    };
    const updateRes = await handleUpdateClient(
      new Request('http://localhost:3000/api/admin/clients/meadowbrook-lawn', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000', cookie },
        body: JSON.stringify({
          config: updatedConfig,
          admin: {
            packageTier: 'pro',
            paymentStatus: 'overdue',
            paymentNotes: 'Invoice #1024 pending',
          },
        }),
      }),
      'meadowbrook-lawn',
      { storage, env }
    );
    assert.equal(updateRes.status, 200);

    const getRes = await handleGetClient(
      new Request('http://localhost:3000/api/admin/clients/meadowbrook-lawn', {
        headers: { cookie },
      }),
      'meadowbrook-lawn',
      { storage, env }
    );
    assert.equal(getRes.status, 200);
    const loaded = (await getRes.json()) as {
      client: {
        config: { business: { tagline?: string } };
        admin: { packageTier: string; paymentStatus: string; paymentNotes?: string };
      };
    };
    assert.equal(loaded.client.config.business.tagline, 'Updated residential care');
    assert.equal(loaded.client.admin.packageTier, 'pro');
    assert.equal(loaded.client.admin.paymentStatus, 'overdue');
    assert.equal(loaded.client.admin.paymentNotes, 'Invoice #1024 pending');
  });

  it('validates uploaded image files and strictly isolates tenant asset paths', async () => {
    const { storage } = makeTempStorage();
    const env = {
      HALDEN_ADMIN_PASSWORD: 'test-admin-passphrase',
      HALDEN_SESSION_SECRET: 'test-session-signing-secret-value',
    };

    const configA = generateLandscapingClientConfig(
      makeSampleOnboarding({
        clientId: 'alpha-turf',
        primaryDomain: 'alphaturf.example',
      })
    );
    const configB = generateLandscapingClientConfig(
      makeSampleOnboarding({
        clientId: 'beta-turf',
        primaryDomain: 'betaturf.example',
      })
    );
    await storage.saveClientConfig('alpha-turf', configA);
    await storage.saveClientConfig('beta-turf', configB);

    const loginRes = await handleAuthLogin(
      new Request('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ password: 'test-admin-passphrase' }),
      }),
      { storage, env }
    );
    const cookie = extractCookieValue(loginRes.headers.get('set-cookie'));

    // Reject oversized file (> 2 MB)
    const hugeForm = new FormData();
    hugeForm.set('category', 'hero');
    hugeForm.set(
      'file',
      new File([new Uint8Array(2 * 1024 * 1024 + 16)], 'huge.png', { type: 'image/png' })
    );
    const hugeRes = await handleUploadAsset(
      new Request('http://localhost:3000/api/admin/clients/alpha-turf/assets', {
        method: 'POST',
        headers: { host: 'localhost:3000', cookie },
        body: hugeForm,
      }),
      'alpha-turf',
      { storage, env }
    );
    assert.equal(hugeRes.status, 400);

    // Reject spoofed MIME / bad magic bytes
    const fakePngForm = new FormData();
    fakePngForm.set('category', 'logo');
    fakePngForm.set(
      'file',
      new File([new TextEncoder().encode('not-a-png-file')], 'fake.png', {
        type: 'image/png',
      })
    );
    const fakeRes = await handleUploadAsset(
      new Request('http://localhost:3000/api/admin/clients/alpha-turf/assets', {
        method: 'POST',
        headers: { host: 'localhost:3000', cookie },
        body: fakePngForm,
      }),
      'alpha-turf',
      { storage, env }
    );
    assert.equal(fakeRes.status, 400);

    // Reject SVG containing <script> XSS
    const xssSvgForm = new FormData();
    xssSvgForm.set('category', 'logo');
    xssSvgForm.set(
      'file',
      new File(
        [new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')],
        'xss.svg',
        { type: 'image/svg+xml' }
      )
    );
    const xssRes = await handleUploadAsset(
      new Request('http://localhost:3000/api/admin/clients/alpha-turf/assets', {
        method: 'POST',
        headers: { host: 'localhost:3000', cookie },
        body: xssSvgForm,
      }),
      'alpha-turf',
      { storage, env }
    );
    assert.equal(xssRes.status, 400);

    // Accept valid PNG for alpha-turf
    const validForm = new FormData();
    validForm.set('category', 'hero');
    validForm.set('file', new File([createValidPngBytes()], 'Yard Hero.png', { type: 'image/png' }));
    const uploadRes = await handleUploadAsset(
      new Request('http://localhost:3000/api/admin/clients/alpha-turf/assets', {
        method: 'POST',
        headers: { host: 'localhost:3000', cookie },
        body: validForm,
      }),
      'alpha-turf',
      { storage, env }
    );
    assert.equal(uploadRes.status, 201);
    const { asset } = (await uploadRes.json()) as {
      asset: { id: string; storageKey: string; publicUrl: string; filename: string };
    };
    assert.ok(asset.storageKey.startsWith('alpha-turf/hero/'));
    assert.ok(asset.publicUrl.startsWith('/images/alpha-turf/hero/'));

    // Path traversal attempt fails
    const traversalRes = await handleReadAsset(
      new Request('http://localhost:3000/api/assets/alpha-turf/..%2Fbeta-turf/hero/x.png', {
        headers: { cookie },
      }),
      'alpha-turf',
      ['..', 'beta-turf', 'hero', asset.filename],
      { storage, env }
    );
    assert.equal(traversalRes.status, 400);

    // beta-turf cannot read or delete alpha-turf's asset
    const crossRead = await handleReadAsset(
      new Request(`http://localhost:3000/api/assets/beta-turf/hero/${asset.filename}`, {
        headers: { cookie },
      }),
      'beta-turf',
      ['hero', asset.filename],
      { storage, env }
    );
    assert.equal(crossRead.status, 404);

    const crossDelete = await handleDeleteAsset(
      new Request(
        `http://localhost:3000/api/admin/clients/beta-turf/assets?assetId=${encodeURIComponent(asset.id)}`,
        {
          method: 'DELETE',
          headers: { host: 'localhost:3000', cookie },
        }
      ),
      'beta-turf',
      { storage, env }
    );
    assert.equal(crossDelete.status, 404);

    // Owner read succeeds
    const ownerRead = await handleReadAsset(
      new Request(`http://localhost:3000/api/assets/alpha-turf/hero/${asset.filename}`, {
        headers: { cookie },
      }),
      'alpha-turf',
      ['hero', asset.filename],
      { storage, env }
    );
    assert.equal(ownerRead.status, 200);
    assert.equal(ownerRead.headers.get('x-content-type-options'), 'nosniff');
  });

  it('requires explicit admin approval and built artifact before deployment', async () => {
    const { rootDir, storage } = makeTempStorage();
    const config = generateLandscapingClientConfig(
      makeSampleOnboarding({ clientId: 'deploy-test-lawn' })
    );
    await storage.saveClientConfig('deploy-test-lawn', config);

    // 1) Explicit approval checkbox false -> APPROVAL_REQUIRED
    const unapproved = await deployClientToCloudflare(
      'deploy-test-lawn',
      false,
      storage,
      {}
    );
    assert.equal(unapproved.deployed, false);
    assert.equal(unapproved.code, 'APPROVAL_REQUIRED');

    // 2) Approved true without built index.html -> BUILD_REQUIRED
    const missingBuild = await deployClientToCloudflare(
      'deploy-test-lawn',
      true,
      storage,
      {}
    );
    assert.equal(missingBuild.deployed, false);
    assert.equal(missingBuild.code, 'BUILD_REQUIRED');

    // 3) Approved true with built index.html but missing CF creds -> CLOUDFLARE_CREDENTIALS_MISSING
    const fakeArtifactDir = path.join(rootDir, 'built-export');
    fs.mkdirSync(fakeArtifactDir, { recursive: true });
    fs.writeFileSync(path.join(fakeArtifactDir, 'index.html'), '<html></html>');
    await storage.updateAdminMetadata('deploy-test-lawn', {
      deploymentStatus: 'built',
      lastBuildOutputDir: fakeArtifactDir,
    });

    const missingCreds = await deployClientToCloudflare(
      'deploy-test-lawn',
      true,
      storage,
      {}
    );
    assert.equal(missingCreds.deployed, false);
    assert.equal(missingCreds.code, 'CLOUDFLARE_CREDENTIALS_MISSING');
  });

  it('supports Cloudflare R2 + KV adapter with isolated tenant keys and billing metadata', async () => {
    const kv = new MemoryKvNamespace();
    const r2 = new MemoryR2Bucket();
    const cfStorage = new CloudflareR2KvStorageAdapter(kv, r2);

    assert.equal(
      await cfStorage.claimAuthRecord({
        passwordHash: 'pbkdf2_sha256$100000$abc$def',
        sessionSecret: 'secret-1',
        claimedAt: new Date().toISOString(),
      }),
      true
    );
    assert.equal(
      await cfStorage.claimAuthRecord({
        passwordHash: 'pbkdf2_sha256$100000$ghi$jkl',
        sessionSecret: 'secret-2',
        claimedAt: new Date().toISOString(),
      }),
      false
    );

    const config = generateLandscapingClientConfig(
      makeSampleOnboarding({ clientId: 'r2-client-one' })
    );
    const bundle = await cfStorage.saveClientConfig('r2-client-one', config, {
      packageTier: 'pro',
      paymentStatus: 'paid',
    });
    assert.equal(bundle.admin.packageTier, 'pro');

    const asset = await cfStorage.saveAsset({
      clientId: 'r2-client-one',
      category: 'logo',
      filename: 'brand.png',
      contentType: 'image/png',
      bytes: createValidPngBytes(),
    });
    assert.ok(asset.storageKey.startsWith('r2-client-one/logo/'));

    const readBack = await cfStorage.readAsset('r2-client-one', ['logo', asset.filename]);
    assert.ok(readBack);
    assert.equal(readBack.contentType, 'image/png');

    // Cross-tenant R2 lookup fails cleanly
    const otherRead = await cfStorage.readAsset('other-client', ['logo', asset.filename]);
    assert.equal(otherRead, null);

    const report = await validateClientBundle(bundle, cfStorage);
    assert.equal(report.valid, true);
    assert.ok(report.routes.includes('/about'));
  });

  it('resolves multi-page and single-page preview routes and rewrites URLs cleanly', () => {
    const multiConfig = generateLandscapingClientConfig(
      makeSampleOnboarding({
        clientId: 'preview-multi',
        structureMode: 'multi-page',
      })
    );

    assert.deepEqual(resolveExpectedPreviewRoutes(multiConfig), [
      '/',
      '/about',
      '/services',
      '/contact',
      '/estimate',
      '/services/weekly-lawn-maintenance',
      '/services/mulch-bed-detailing',
    ]);

    const aboutRoute = resolvePreviewRoute(multiConfig, ['about']);
    assert.equal(aboutRoute?.kind, 'page');
    if (aboutRoute?.kind === 'page') {
      assert.ok(aboutRoute.sections.includes('about'));
    }

    const detailRoute = resolvePreviewRoute(multiConfig, [
      'services',
      'weekly-lawn-maintenance',
    ]);
    assert.equal(detailRoute?.kind, 'service-detail');

    const disabledGallery = resolvePreviewRoute(multiConfig, ['projects']);
    assert.equal(disabledGallery, null);

    assert.equal(
      rewriteAssetSrcForPreview('preview-multi', '/images/preview-multi/hero/yard.jpg'),
      '/api/assets/preview-multi/hero/yard.jpg'
    );
    assert.equal(
      rewriteAssetSrcForPreview('oakridge-outdoor', '/images/oakridge/hero.svg'),
      '/api/assets/oakridge-outdoor/oakridge/hero.svg'
    );

    const rewrittenNav = rewriteNavigationForPreview(
      'preview-multi',
      multiConfig.website.navigation
    );
    assert.equal(rewrittenNav.items[0]?.href, '/preview/preview-multi/about');
    assert.equal(rewrittenNav.items[1]?.href, '/preview/preview-multi/services');
    assert.equal(rewrittenNav.primaryCta?.href, '/preview/preview-multi/estimate');
  });

  it('binds all asset categories to config, atomically replaces files, and cleans stale refs on delete', async () => {
    const { storage } = makeTempStorage();
    const env = {
      HALDEN_ADMIN_PASSWORD: 'test-admin-passphrase',
      HALDEN_SESSION_SECRET: 'test-session-signing-secret-value',
    };

    const baseConfig = generateLandscapingClientConfig(
      makeSampleOnboarding({
        clientId: 'pinecrest-landscapes',
        primaryDomain: 'pinecrestlandscapes.example',
        structureMode: 'single-page',
      })
    );
    await storage.saveClientConfig('pinecrest-landscapes', baseConfig);

    const loginRes = await handleAuthLogin(
      new Request('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ password: 'test-admin-passphrase' }),
      }),
      { storage, env }
    );
    const cookie = extractCookieValue(loginRes.headers.get('set-cookie'));

    const uploadCategory = async (
      category: string,
      filename: string,
      replaceAssetId?: string
    ) => {
      const form = new FormData();
      form.set('category', category);
      if (replaceAssetId) form.set('replaceAssetId', replaceAssetId);
      form.set('file', new File([createValidPngBytes()], filename, { type: 'image/png' }));
      const res = await handleUploadAsset(
        new Request('http://localhost:3000/api/admin/clients/pinecrest-landscapes/assets', {
          method: 'POST',
          headers: { host: 'localhost:3000', cookie },
          body: form,
        }),
        'pinecrest-landscapes',
        { storage, env }
      );
      assert.equal(res.status, 201);
      return (await res.json()) as {
        asset: { id: string; publicUrl: string; filename: string };
        client: { config: ReturnType<typeof generateLandscapingClientConfig> };
      };
    };

    const logoUp = await uploadCategory('logo', 'logo-v1.png');
    const heroUp = await uploadCategory('hero', 'hero-v1.png');
    const serviceUp = await uploadCategory('service', 'mowing-v1.png');
    const galleryUp = await uploadCategory('gallery', 'patio-v1.png');
    const teamUp = await uploadCategory('team', 'crew-v1.png');
    const ogUp = await uploadCategory('og', 'og-v1.png');

    let next = assignAssetToSlotInConfig(baseConfig, logoUp.asset, { type: 'logo' });
    next = assignAssetToSlotInConfig(next, heroUp.asset, { type: 'hero' });
    next = assignAssetToSlotInConfig(next, serviceUp.asset, {
      type: 'service',
      serviceId: 'weekly-lawn-maintenance',
    });
    next = assignAssetToSlotInConfig(next, galleryUp.asset, {
      type: 'gallery',
      title: 'Backyard Patio',
      category: 'Hardscaping',
    });
    next = assignAssetToSlotInConfig(next, teamUp.asset, {
      type: 'team',
      caption: 'Pinecrest Crew',
    });
    next = assignAssetToSlotInConfig(next, ogUp.asset, { type: 'og' });

    assert.equal(next.business.logo?.src, logoUp.asset.publicUrl);
    assert.equal(next.website.sections.hero?.backgroundImage?.src, heroUp.asset.publicUrl);
    assert.equal(next.services[0]?.image?.src, serviceUp.asset.publicUrl);
    assert.equal(next.gallery[0]?.image.src, galleryUp.asset.publicUrl);
    assert.equal(next.website.features.enableGallery, true);
    assert.ok(next.website.sections.enabledSections.includes('gallery'));
    assert.ok(next.website.sections.enabledSections.includes('about'));
    assert.equal(next.website.sections.about?.teamPhotos?.[0]?.src, teamUp.asset.publicUrl);
    assert.equal(next.seo.openGraphImage?.src, ogUp.asset.publicUrl);
    assert.ok(describeAssetUsage(next, logoUp.asset.publicUrl).includes('Logo'));

    const updateRes = await handleUpdateClient(
      new Request('http://localhost:3000/api/admin/clients/pinecrest-landscapes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000', cookie },
        body: JSON.stringify({ config: next }),
      }),
      'pinecrest-landscapes',
      { storage, env }
    );
    assert.equal(updateRes.status, 200);

    // Replace logo atomically -> old asset removed, config updated to v2
    const logoV2 = await uploadCategory('logo', 'logo-v2.png', logoUp.asset.id);
    assert.equal(logoV2.client.config.business.logo?.src, logoV2.asset.publicUrl);
    assert.notEqual(logoV2.asset.publicUrl, logoUp.asset.publicUrl);

    // Delete service asset -> config service[0].image must be cleaned up automatically
    const delRes = await handleDeleteAsset(
      new Request(
        `http://localhost:3000/api/admin/clients/pinecrest-landscapes/assets?assetId=${encodeURIComponent(serviceUp.asset.id)}`,
        { method: 'DELETE', headers: { host: 'localhost:3000', cookie } }
      ),
      'pinecrest-landscapes',
      { storage, env }
    );
    assert.equal(delRes.status, 200);
    const delBody = (await delRes.json()) as {
      ok: boolean;
      client: { config: ReturnType<typeof generateLandscapingClientConfig> };
    };
    assert.equal(delBody.ok, true);
    assert.equal(delBody.client.config.services[0]?.image, undefined);
  });

  it('creates, updates, previews, and binds assets for non-landscaping and web-application client projects', async () => {
    const { storage } = makeTempStorage();
    const env = {
      HALDEN_ADMIN_PASSWORD: 'test-admin-passphrase',
      HALDEN_SESSION_SECRET: 'test-session-signing-secret-value',
    };

    const loginRes = await handleAuthLogin(
      new Request('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ password: 'test-admin-passphrase' }),
      }),
      { storage, env }
    );
    const cookie = extractCookieValue(loginRes.headers.get('set-cookie'));

    // Create a remote/online custom-industry Web Application client (no address, no serviceAreas)
    const createAppRes = await handleCreateClient(
      new Request('http://localhost:3000/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000', cookie },
        body: JSON.stringify({
          onboarding: {
            clientId: 'verve-booking-app',
            projectType: 'web-application',
            businessName: 'Verve Studio Suite',
            industry: 'education',
            industryLabel: 'Music Academy & Lesson Portal',
            niche: 'Online & in-person music instruction',
            businessModel: 'Monthly Tuition Subscription',
            description: 'Student lesson portal, scheduling, and billing overview for music schools.',
            primaryDomain: 'vervestudio.example',
            phone: '(512) 555-0194',
            email: 'admin@vervestudio.example',
            leadHandling: { mode: 'email' },
            structureMode: 'multi-page',
            enabledPages: ['home', 'services', 'pricing', 'faq', 'app', 'contact', 'estimate'],
            appSpec: {
              appTitle: 'Verve Student & Instructor App',
              selectedModules: ['customer-portal', 'booking-system', 'dashboard'],
              customModuleNames: ['Practice Log Tracker'],
            },
          },
          packageTier: 'pro',
          paymentStatus: 'paid',
        }),
      }),
      { storage, env }
    );
    assert.equal(createAppRes.status, 201);
    const createdApp = (await createAppRes.json()) as {
      client: {
        clientId: string;
        config: {
          business: { industry: string; projectType?: string };
          website: {
            sections: {
              pricing?: { tiers: Array<{ id: string; name: string }> };
              customBlocks?: Array<{ id: string }>;
            };
          };
          applicationSpec?: { modules: Array<{ id: string }> };
        };
        previewRoutes: string[];
      };
    };

    assert.equal(createdApp.client.config.business.industry, 'education');
    assert.equal(createdApp.client.config.business.projectType, 'web-application');
    assert.equal(createdApp.client.config.applicationSpec?.modules.length, 4);
    assert.ok(createdApp.client.previewRoutes.includes('/pricing'));
    assert.ok(createdApp.client.previewRoutes.includes('/faq'));
    assert.ok(createdApp.client.previewRoutes.includes('/app'));

    const appRoute = resolvePreviewRoute(createdApp.client.config as never, ['app']);
    assert.equal(appRoute?.kind, 'page');
    if (appRoute?.kind === 'page') {
      assert.ok(appRoute.sections.includes('appBlueprint'));
    }

    // Upload a hero asset and bind it cleanly to the non-landscaping web-app config
    const heroForm = new FormData();
    heroForm.set('category', 'hero');
    heroForm.set('file', new File([createValidPngBytes()], 'studio-hero.png', { type: 'image/png' }));
    const heroUploadRes = await handleUploadAsset(
      new Request('http://localhost:3000/api/admin/clients/verve-booking-app/assets', {
        method: 'POST',
        headers: { host: 'localhost:3000', cookie },
        body: heroForm,
      }),
      'verve-booking-app',
      { storage, env }
    );
    assert.equal(heroUploadRes.status, 201);
    const heroUpload = (await heroUploadRes.json()) as {
      asset: { publicUrl: string; filename: string; id: string; storageKey: string };
    };

    const withAsset = assignAssetToSlotInConfig(
      createdApp.client.config as never,
      heroUpload.asset as never,
      { type: 'hero' }
    );
    const updateRes = await handleUpdateClient(
      new Request('http://localhost:3000/api/admin/clients/verve-booking-app', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000', cookie },
        body: JSON.stringify({ config: withAsset }),
      }),
      'verve-booking-app',
      { storage, env }
    );
    assert.equal(updateRes.status, 200);
  });
});
