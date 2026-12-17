import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  listClientIds,
  loadClientConfig,
  resolveClientsDirectory,
  validateAllClientConfigs,
} from '../lib/client-config';
import {
  buildLocalBusinessJsonLd,
  buildRobotsConfig,
  buildSiteMetadata,
  buildSitemapEntries,
} from '../lib/seo';
import { SiteShell } from '../components/shell/SiteShell';
import { SectionRenderer } from '../components/sections/SectionRenderer';

const repoRoot = path.resolve(process.cwd(), '../..');
const fixtureClientsDir = path.join(repoRoot, 'tests', 'fixtures', 'clients');

describe('Multi-client management, isolation, and security', () => {
  it('discovers production and fixture clients and enforces valid registry uniqueness', () => {
    const prodReport = validateAllClientConfigs();
    assert.equal(prodReport.errors.length, 0);
    assert.deepEqual(
      prodReport.validClients.map((c) => c.clientId),
      ['oakridge-outdoor']
    );

    const fixtureIds = listClientIds({ clientsDir: fixtureClientsDir });
    assert.deepEqual(fixtureIds, ['cedar-creek-fixture']);

    const fixtureReport = validateAllClientConfigs({ clientsDir: fixtureClientsDir });
    assert.equal(fixtureReport.errors.length, 0);
    assert.equal(fixtureReport.validClients[0]?.clientId, 'cedar-creek-fixture');
    assert.equal(
      fixtureReport.validClients[0]?.primaryDomain,
      'cedarcreekfixture.example'
    );
  });

  it('rejects duplicate client IDs, duplicate domains, siteId mismatches, industry mismatches, and invalid directories', () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'halden-registry-'));
    try {
      const baseOakridge = JSON.parse(
        fs.readFileSync(
          path.join(repoRoot, 'clients', 'oakridge-outdoor', 'client.config.json'),
          'utf8'
        )
      ) as Record<string, unknown>;

      // Valid client A
      const dirA = path.join(tempRoot, 'client-alpha');
      fs.mkdirSync(dirA, { recursive: true });
      const configA = structuredClone(baseOakridge) as {
        business: { id: string; displayName: string; industry: string };
        website: { siteId: string; primaryDomain: string };
      };
      configA.business.id = 'client-alpha';
      configA.business.displayName = 'Alpha Landscaping';
      configA.website.siteId = 'client-alpha';
      configA.website.primaryDomain = 'alpha-landscaping.example';
      fs.writeFileSync(path.join(dirA, 'client.config.json'), JSON.stringify(configA));

      // Duplicate business.id inside another directory
      const dirB = path.join(tempRoot, 'client-beta');
      fs.mkdirSync(dirB, { recursive: true });
      const configB = structuredClone(configA);
      configB.website.primaryDomain = 'beta-landscaping.example';
      fs.writeFileSync(path.join(dirB, 'client.config.json'), JSON.stringify(configB));

      // Non-landscaping general industry client (now supported)
      const dirC = path.join(tempRoot, 'client-plumbing');
      fs.mkdirSync(dirC, { recursive: true });
      const configC = structuredClone(configA);
      configC.business.id = 'client-plumbing';
      configC.business.industry = 'plumbing';
      configC.website.siteId = 'client-plumbing';
      configC.website.primaryDomain = 'plumbing.example';
      fs.writeFileSync(path.join(dirC, 'client.config.json'), JSON.stringify(configC));

      // Invalid schema client
      const dirD = path.join(tempRoot, 'client-broken');
      fs.mkdirSync(dirD, { recursive: true });
      const configD = structuredClone(baseOakridge) as Record<string, unknown> & {
        business: { id: string };
        website: { siteId: string; primaryDomain: string };
        contact: { email: string };
      };
      configD.schemaVersion = '9.9';
      configD.business.id = 'client-broken';
      configD.website.siteId = 'client-broken';
      configD.website.primaryDomain = 'broken.example';
      configD.contact.email = 'not-an-email';
      fs.writeFileSync(path.join(dirD, 'client.config.json'), JSON.stringify(configD));

      // Stray non-directory file inside clients/
      fs.writeFileSync(path.join(tempRoot, 'stray-file.txt'), 'not a client');

      const report = validateAllClientConfigs({ clientsDir: tempRoot });
      assert.deepEqual(
        report.validClients.map((c) => c.clientId).sort(),
        ['client-alpha', 'client-plumbing']
      );
      assert.equal(report.errors.length, 3);

      const errorMessages = report.errors.map((e) => `${e.clientId}: ${e.message}`).join('\n');
      assert.match(errorMessages, /client-beta:.*does not match business\.id/);
      assert.match(errorMessages, /client-broken:.*Invalid client configuration/);
      assert.match(errorMessages, /stray-file\.txt:.*Unexpected non-directory/);

      // Test duplicate domain detection when business.id matches folder
      const dirDupDomain = path.join(tempRoot, 'client-gamma');
      fs.mkdirSync(dirDupDomain, { recursive: true });
      const configDupDomain = structuredClone(configA);
      configDupDomain.business.id = 'client-gamma';
      configDupDomain.website.siteId = 'client-gamma';
      fs.writeFileSync(
        path.join(dirDupDomain, 'client.config.json'),
        JSON.stringify(configDupDomain)
      );

      const domainReport = validateAllClientConfigs({ clientsDir: tempRoot });
      assert.ok(
        domainReport.errors.some((e) => e.message.includes('Duplicate website.primaryDomain'))
      );

      // Test siteId mismatch rejection on direct loadClientConfig
      const dirMismatch = path.join(tempRoot, 'client-mismatch');
      fs.mkdirSync(dirMismatch, { recursive: true });
      const configMismatch = structuredClone(configA);
      configMismatch.business.id = 'client-mismatch';
      configMismatch.website.siteId = 'client-alpha';
      fs.writeFileSync(
        path.join(dirMismatch, 'client.config.json'),
        JSON.stringify(configMismatch)
      );

      assert.throws(
        () => loadClientConfig({ clientId: 'client-mismatch', clientsDir: tempRoot }),
        /does not match website\.siteId/
      );

      // Invalid HALDEN_CLIENTS_DIR handling
      assert.throws(
        () => resolveClientsDirectory(undefined, { HALDEN_CLIENTS_DIR: '   ' }),
        /Invalid clients directory/
      );
      assert.throws(
        () =>
          resolveClientsDirectory(undefined, {
            HALDEN_CLIENTS_DIR: path.join(tempRoot, 'nonexistent'),
          }),
        /does not exist/
      );
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('isolates two independently configured clients across HTML, theme, SEO, and fresh loading', () => {
    const oakridge = loadClientConfig({
      env: { HALDEN_CLIENT_ID: 'oakridge-outdoor' },
    });
    const cedar = loadClientConfig({
      env: {
        HALDEN_CLIENT_ID: 'cedar-creek-fixture',
        HALDEN_CLIENTS_DIR: fixtureClientsDir,
      },
    });

    // Mutate local reference to verify no shared mutable cache leaks on next load
    oakridge.business.displayName = 'MUTATED TEMP';
    const oakridgeFresh = loadClientConfig({
      env: { HALDEN_CLIENT_ID: 'oakridge-outdoor' },
    });
    assert.equal(oakridgeFresh.business.displayName, 'Oakridge Outdoor & Turf');

    const oakHtml = renderToStaticMarkup(
      <SiteShell config={oakridgeFresh}>
        <SectionRenderer config={oakridgeFresh} />
      </SiteShell>
    );
    const cedarHtml = renderToStaticMarkup(
      <SiteShell config={cedar}>
        <SectionRenderer config={cedar} />
      </SiteShell>
    );

    // Distinct branding tokens & typography scales
    assert.match(oakHtml, /--hs-color-primary:#1b4332/);
    assert.doesNotMatch(oakHtml, /#0f3d3e/);
    assert.match(cedarHtml, /--hs-color-primary:#0f3d3e/);
    assert.doesNotMatch(cedarHtml, /#1b4332/);

    // Distinct enabled section sequences
    const oakSections = [...oakHtml.matchAll(/data-section-type="([^"]+)"/g)].map((m) => m[1]);
    const cedarSections = [...cedarHtml.matchAll(/data-section-type="([^"]+)"/g)].map(
      (m) => m[1]
    );
    assert.deepEqual(oakSections, [
      'hero',
      'trustSignals',
      'services',
      'seasonal',
      'gallery',
      'serviceAreas',
      'testimonials',
      'estimate',
    ]);
    assert.deepEqual(cedarSections, [
      'hero',
      'services',
      'serviceAreas',
      'testimonials',
      'estimate',
    ]);

    // Zero cross-client content, asset, contact, or routing leakage
    assert.match(oakHtml, /Oakridge Outdoor &amp; Turf/);
    assert.match(oakHtml, /\/images\/oakridge\/logo\.svg/);
    assert.doesNotMatch(oakHtml, /Cedar Creek/);
    assert.doesNotMatch(oakHtml, /cedar-creek-fixture/);
    assert.doesNotMatch(oakHtml, /704\) 555-0147/);
    assert.doesNotMatch(oakHtml, /estimates@oakridgeoutdoor\.example/);

    assert.match(cedarHtml, /Cedar Creek Lawn &amp; Stone/);
    assert.match(cedarHtml, /\/images\/cedar-creek-fixture\/logo\.svg/);
    assert.doesNotMatch(cedarHtml, /Oakridge/);
    assert.doesNotMatch(cedarHtml, /oakridge/);
    assert.doesNotMatch(cedarHtml, /919\) 555-0182/);
    assert.doesNotMatch(cedarHtml, /leads@cedarcreekfixture\.example/);

    // Independent SEO metadata, sitemap, robots, JSON-LD
    const oakMeta = buildSiteMetadata(oakridgeFresh);
    const cedarMeta = buildSiteMetadata(cedar);
    assert.equal(oakMeta.metadataBase?.toString(), 'https://oakridgeoutdoor.example/');
    assert.equal(cedarMeta.metadataBase?.toString(), 'https://cedarcreekfixture.example/');
    assert.equal(buildSitemapEntries(cedar)[0]?.url, 'https://cedarcreekfixture.example');
    assert.equal(
      buildRobotsConfig(oakridgeFresh).sitemap,
      'https://oakridgeoutdoor.example/sitemap.xml'
    );
    assert.deepEqual(buildRobotsConfig(cedar), {
      rules: { userAgent: '*', disallow: '/' },
    });
    assert.equal(buildLocalBusinessJsonLd(cedar).name, 'Cedar Creek Lawn & Stone');
  });

  it('rejects missing client assets via CLI validation script', () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'halden-missing-asset-'));
    try {
      const fixtureDir = path.join(tempRoot, 'cedar-creek-fixture');
      fs.mkdirSync(fixtureDir, { recursive: true });
      fs.copyFileSync(
        path.join(fixtureClientsDir, 'cedar-creek-fixture', 'client.config.json'),
        path.join(fixtureDir, 'client.config.json')
      );

      const validateRes = spawnSync(
        process.execPath,
        [
          path.join(repoRoot, 'scripts', 'clients.mjs'),
          'validate',
          '--clients-dir',
          tempRoot,
          '--skip-packages',
        ],
        {
          cwd: repoRoot,
          encoding: 'utf8',
        }
      );
      assert.notEqual(validateRes.status, 0);
      assert.match(validateRes.stderr, /Missing local asset/);
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('requires explicit HALDEN_CLIENT_ID in site-engine and CLI build scripts (no silent default)', () => {
    const cleanEnv = { ...process.env };
    delete cleanEnv.HALDEN_CLIENT_ID;

    const siteBuildRes = spawnSync(
      process.execPath,
      [path.join(repoRoot, 'apps', 'site-engine', 'scripts', 'build-site.mjs')],
      {
        cwd: path.join(repoRoot, 'apps', 'site-engine'),
        env: cleanEnv,
        encoding: 'utf8',
      }
    );
    assert.notEqual(siteBuildRes.status, 0);
    assert.match(siteBuildRes.stderr, /Missing HALDEN_CLIENT_ID/);

    const cliBuildRes = spawnSync(
      process.execPath,
      [path.join(repoRoot, 'scripts', 'clients.mjs'), 'build', '--skip-packages'],
      {
        cwd: repoRoot,
        env: cleanEnv,
        encoding: 'utf8',
      }
    );
    assert.notEqual(cliBuildRes.status, 0);
    assert.match(cliBuildRes.stderr, /Missing HALDEN_CLIENT_ID/);

    const cfPagesRootBuildRes = spawnSync(
      process.execPath,
      [path.join(repoRoot, 'scripts', 'build-root.mjs')],
      {
        cwd: repoRoot,
        env: { ...cleanEnv, CF_PAGES: '1' },
        encoding: 'utf8',
      }
    );
    assert.notEqual(cfPagesRootBuildRes.status, 0);
    assert.match(cfPagesRootBuildRes.stderr, /CF_PAGES=1.*HALDEN_CLIENT_ID/);
  });

  it('verifies shared source modules contain no hardcoded client data or runtime client fs calls in components', () => {
    const scanDirs = [
      path.join(repoRoot, 'packages', 'shared-types', 'src'),
      path.join(repoRoot, 'packages', 'config-schema', 'src'),
      path.join(repoRoot, 'packages', 'core', 'src'),
      path.join(repoRoot, 'packages', 'industries', 'src'),
      path.join(repoRoot, 'apps', 'site-engine', 'src', 'components'),
    ];

    const clientMarkers = [
      'Oakridge Outdoor',
      'oakridgeoutdoor.example',
      'Cedar Creek Lawn',
      'cedarcreekfixture.example',
      '919) 555-0182',
      '704) 555-0147',
    ];

    const collectSourceFiles = (dir: string): string[] => {
      const files: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === '__tests__') continue;
          files.push(...collectSourceFiles(full));
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
          files.push(full);
        }
      }
      return files;
    };

    for (const dir of scanDirs) {
      for (const file of collectSourceFiles(dir)) {
        const content = fs.readFileSync(file, 'utf8');
        for (const marker of clientMarkers) {
          assert.equal(
            content.includes(marker),
            false,
            `Unexpected hardcoded client marker "${marker}" in "${file}"`
          );
        }
      }
    }
  });
});
