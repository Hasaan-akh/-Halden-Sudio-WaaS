import fs from 'node:fs';
import path from 'node:path';
import {
  clientAdminMetadataSchema,
  clientAssetCategorySchema,
  clientAssetRecordSchema,
  slugSchema,
} from '@halden-studio/config-schema';
import {
  validateLandscapingClientConfig,
  type LandscapingClientConfig,
} from '@halden-studio/industries';
import type {
  ClientAdminMetadata,
  ClientAssetCategory,
  ClientAssetRecord,
} from '@halden-studio/shared-types';

export const MAX_ASSET_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_ASSET_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);

export interface KvNamespaceLike {
  get(key: string, type?: 'text'): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string }): Promise<{ keys: Array<{ name: string }> }>;
}

export interface R2ObjectLike {
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: { contentType?: string };
}

export interface R2BucketLike {
  get(key: string): Promise<R2ObjectLike | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

export interface PortalAuthRecord {
  passwordHash: string;
  sessionSecret: string;
  claimedAt: string;
}

export interface PortalClientBundle {
  clientId: string;
  config: LandscapingClientConfig;
  admin: ClientAdminMetadata;
  assets: ClientAssetRecord[];
}

export interface SaveAssetInput {
  clientId: string;
  category: ClientAssetCategory;
  filename: string;
  contentType: string;
  bytes: Uint8Array;
}

export interface PortalStorageAdapter {
  readonly backendName: 'local-workspace' | 'cloudflare-r2-kv';
  getAuthRecord(): Promise<PortalAuthRecord | null>;
  claimAuthRecord(record: PortalAuthRecord): Promise<boolean>;
  updateSessionSecret(sessionSecret: string): Promise<void>;
  listClients(): Promise<PortalClientBundle[]>;
  getClient(clientId: string): Promise<PortalClientBundle | null>;
  saveClientConfig(
    clientId: string,
    config: LandscapingClientConfig,
    adminPatch?: Partial<ClientAdminMetadata>
  ): Promise<PortalClientBundle>;
  updateAdminMetadata(
    clientId: string,
    patch: Partial<ClientAdminMetadata>
  ): Promise<ClientAdminMetadata>;
  listAssets(clientId: string): Promise<ClientAssetRecord[]>;
  saveAsset(input: SaveAssetInput): Promise<ClientAssetRecord>;
  readAsset(
    clientId: string,
    assetPathSegments: string[]
  ): Promise<{ bytes: Uint8Array; contentType: string } | null>;
  deleteAsset(clientId: string, assetId: string): Promise<boolean>;
}

export class PortalValidationError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'PortalValidationError';
    this.status = status;
  }
}

export function resolveRepoRoot(startDir = process.cwd()): string {
  let current = path.resolve(startDir);
  for (let depth = 0; depth < 8; depth += 1) {
    if (
      fs.existsSync(path.join(current, 'pnpm-workspace.yaml')) &&
      fs.existsSync(path.join(current, 'clients'))
    ) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return path.resolve(startDir);
}

export function assertValidClientSlug(clientId: string): string {
  const parsed = slugSchema.safeParse(clientId);
  if (!parsed.success) {
    throw new PortalValidationError(
      `Invalid client ID "${clientId}": must be a lowercase slug.`
    );
  }
  return parsed.data;
}

function sanitizeFilename(rawName: string, contentType: string): string {
  const base = path.posix.basename(rawName.replace(/\\/g, '/')).toLowerCase();
  const extByMime: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
    'image/svg+xml': '.svg',
  };
  const expectedExt = extByMime[contentType] ?? '.png';
  const rawStem = base.replace(/\.[a-z0-9]+$/i, '');
  const cleanStem = rawStem
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const stem = cleanStem || 'asset';
  return `${stem}${expectedExt}`;
}

function hasMagicBytes(bytes: Uint8Array, expected: number[], offset = 0): boolean {
  if (bytes.length < offset + expected.length) {
    return false;
  }
  return expected.every((byte, idx) => bytes[offset + idx] === byte);
}

function validateSafeSvg(bytes: Uint8Array): Uint8Array {
  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  const trimmed = decoded.trim();
  if (!/<svg[\s>]/i.test(trimmed) || !/<\/svg>\s*$/i.test(trimmed)) {
    throw new PortalValidationError('Uploaded SVG file is malformed.');
  }

  const dangerousPatterns = [
    /<script\b/i,
    /<foreignObject\b/i,
    /<iframe\b/i,
    /javascript:/i,
    /vbscript:/i,
    /data:text\/html/i,
    /\son[a-z]+\s*=/i,
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(trimmed)) {
      throw new PortalValidationError(
        'Uploaded SVG contains disallowed active script or event handler markup.'
      );
    }
  }

  return new TextEncoder().encode(trimmed);
}

export function validateAndSanitizeAssetUpload(input: SaveAssetInput): {
  clientId: string;
  category: ClientAssetCategory;
  safeFilename: string;
  contentType: string;
  bytes: Uint8Array;
  storageKey: string;
  publicUrl: string;
} {
  const clientId = assertValidClientSlug(input.clientId);
  const categoryResult = clientAssetCategorySchema.safeParse(input.category);
  if (!categoryResult.success) {
    throw new PortalValidationError(`Invalid asset category "${input.category}".`);
  }
  const category = categoryResult.data;

  if (!ALLOWED_ASSET_MIME_TYPES.has(input.contentType)) {
    throw new PortalValidationError(
      `Unsupported image MIME type "${input.contentType}". Allowed: PNG, JPEG, WebP, SVG.`
    );
  }

  if (input.bytes.byteLength === 0) {
    throw new PortalValidationError('Uploaded file cannot be empty.');
  }
  if (input.bytes.byteLength > MAX_ASSET_BYTES) {
    throw new PortalValidationError(
      `Uploaded file exceeds the 2 MB size limit (${input.bytes.byteLength} bytes).`
    );
  }

  let verifiedBytes = input.bytes;

  switch (input.contentType) {
    case 'image/png':
      if (!hasMagicBytes(input.bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
        throw new PortalValidationError('File signature does not match PNG image data.');
      }
      break;
    case 'image/jpeg':
      if (!hasMagicBytes(input.bytes, [0xff, 0xd8, 0xff])) {
        throw new PortalValidationError('File signature does not match JPEG image data.');
      }
      break;
    case 'image/webp': {
      const riff = hasMagicBytes(input.bytes, [0x52, 0x49, 0x46, 0x46], 0);
      const webp = hasMagicBytes(input.bytes, [0x57, 0x45, 0x42, 0x50], 8);
      if (!riff || !webp) {
        throw new PortalValidationError('File signature does not match WebP image data.');
      }
      break;
    }
    case 'image/svg+xml':
      verifiedBytes = validateSafeSvg(input.bytes);
      break;
  }

  const stamp = Date.now().toString(36);
  const cleanName = sanitizeFilename(input.filename, input.contentType);
  const safeFilename = `${stamp}-${cleanName}`;
  const storageKey = `${clientId}/${category}/${safeFilename}`;
  const publicUrl = `/images/${clientId}/${category}/${safeFilename}`;

  return {
    clientId,
    category,
    safeFilename,
    contentType: input.contentType,
    bytes: verifiedBytes,
    storageKey,
    publicUrl,
  };
}

export function sanitizeAssetRelativeSegments(segments: string[]): string[] {
  if (!Array.isArray(segments) || segments.length === 0) {
    throw new PortalValidationError('Missing asset path.', 400);
  }

  return segments.map((segment) => {
    const trimmed = segment.trim();
    if (
      !trimmed ||
      trimmed === '.' ||
      trimmed === '..' ||
      trimmed.includes('/') ||
      trimmed.includes('\\') ||
      trimmed.includes('\0') ||
      trimmed.includes('..') ||
      trimmed.startsWith('.')
    ) {
      throw new PortalValidationError('Invalid asset path segment.', 400);
    }
    return trimmed;
  });
}

function guessContentTypeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
}

function buildDefaultAdminMetadata(clientId: string): ClientAdminMetadata {
  const now = new Date().toISOString();
  return clientAdminMetadataSchema.parse({
    clientId,
    packageTier: 'starter',
    paymentStatus: 'pending',
    deploymentStatus: 'draft',
    cloudflareProjectName: clientId,
    createdAt: now,
    updatedAt: now,
  });
}

function atomicWriteFile(filePath: string, content: string | Uint8Array): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, content);
  fs.renameSync(tempPath, filePath);
}

function confineInside(baseDir: string, targetPath: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)
  ) {
    throw new PortalValidationError('Access outside tenant directory is prohibited.', 403);
  }
  return resolvedTarget;
}

export interface LocalWorkspaceStorageOptions {
  clientsDir?: string;
  portalDataDir?: string;
}

export class LocalWorkspaceStorageAdapter implements PortalStorageAdapter {
  readonly backendName = 'local-workspace' as const;
  readonly clientsDir: string;
  readonly portalDataDir: string;

  constructor(options: LocalWorkspaceStorageOptions = {}) {
    const repoRoot = resolveRepoRoot();
    this.clientsDir = options.clientsDir
      ? path.resolve(options.clientsDir)
      : process.env.HALDEN_CLIENTS_DIR
        ? path.resolve(process.env.HALDEN_CLIENTS_DIR)
        : path.join(repoRoot, 'clients');
    this.portalDataDir = options.portalDataDir
      ? path.resolve(options.portalDataDir)
      : process.env.HALDEN_PORTAL_DATA_DIR
        ? path.resolve(process.env.HALDEN_PORTAL_DATA_DIR)
        : path.join(repoRoot, '.halden-portal-data');
  }

  private authFilePath(): string {
    return path.join(this.portalDataDir, 'auth.json');
  }

  private metaFilePath(clientId: string): string {
    const slug = assertValidClientSlug(clientId);
    return confineInside(
      path.join(this.portalDataDir, 'meta'),
      path.join(this.portalDataDir, 'meta', `${slug}.json`)
    );
  }

  private assetsIndexFilePath(clientId: string): string {
    const slug = assertValidClientSlug(clientId);
    return confineInside(
      path.join(this.portalDataDir, 'assets'),
      path.join(this.portalDataDir, 'assets', `${slug}.json`)
    );
  }

  private clientDir(clientId: string): string {
    const slug = assertValidClientSlug(clientId);
    return confineInside(this.clientsDir, path.join(this.clientsDir, slug));
  }

  async getAuthRecord(): Promise<PortalAuthRecord | null> {
    const file = this.authFilePath();
    if (!fs.existsSync(file)) {
      return null;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as PortalAuthRecord;
      if (!parsed.passwordHash || !parsed.sessionSecret) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async claimAuthRecord(record: PortalAuthRecord): Promise<boolean> {
    const file = this.authFilePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    try {
      fs.writeFileSync(file, JSON.stringify(record, null, 2), { flag: 'wx' });
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
        return false;
      }
      throw error;
    }
  }

  async updateSessionSecret(sessionSecret: string): Promise<void> {
    const existing = await this.getAuthRecord();
    if (!existing) {
      return;
    }
    atomicWriteFile(
      this.authFilePath(),
      JSON.stringify({ ...existing, sessionSecret }, null, 2)
    );
  }

  private readAdminMetaSync(clientId: string): ClientAdminMetadata {
    const metaPath = this.metaFilePath(clientId);
    if (!fs.existsSync(metaPath)) {
      return buildDefaultAdminMetadata(clientId);
    }
    const raw = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as unknown;
    return clientAdminMetadataSchema.parse(raw);
  }

  private discoverPreexistingClientPublicImages(clientId: string): ClientAssetRecord[] {
    const imagesRoot = path.join(this.clientDir(clientId), 'public', 'images');
    if (!fs.existsSync(imagesRoot)) {
      return [];
    }
    const records: ClientAssetRecord[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile()) {
          const relFromImages = path.relative(imagesRoot, full).split(path.sep).join('/');
          const stat = fs.statSync(full);
          records.push({
            id: `existing:${relFromImages}`,
            clientId,
            category: 'other',
            filename: entry.name,
            contentType: guessContentTypeFromFilename(entry.name),
            sizeBytes: stat.size,
            storageKey: `${clientId}/${relFromImages}`,
            publicUrl: `/images/${relFromImages}`,
            uploadedAt: stat.mtime.toISOString(),
          });
        }
      }
    };
    walk(imagesRoot);
    return records;
  }

  async listAssets(clientId: string): Promise<ClientAssetRecord[]> {
    const slug = assertValidClientSlug(clientId);
    const indexPath = this.assetsIndexFilePath(slug);
    let stored: ClientAssetRecord[] = [];
    if (fs.existsSync(indexPath)) {
      const parsed = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as unknown[];
      stored = parsed.map((item) => clientAssetRecordSchema.parse(item));
    }
    const knownUrls = new Set(stored.map((item) => item.publicUrl));
    const discovered = this.discoverPreexistingClientPublicImages(slug).filter(
      (item) => !knownUrls.has(item.publicUrl)
    );
    return [...stored, ...discovered];
  }

  async getClient(clientId: string): Promise<PortalClientBundle | null> {
    const slug = assertValidClientSlug(clientId);
    const configPath = path.join(this.clientDir(slug), 'client.config.json');
    if (!fs.existsSync(configPath)) {
      return null;
    }

    const rawConfig = JSON.parse(fs.readFileSync(configPath, 'utf8')) as unknown;
    const validation = validateLandscapingClientConfig(rawConfig);
    if (!validation.success) {
      const details = validation.issues.map((i) => `${i.path}: ${i.message}`).join('; ');
      throw new PortalValidationError(`Invalid client config for "${slug}": ${details}`);
    }

    return {
      clientId: slug,
      config: validation.data,
      admin: this.readAdminMetaSync(slug),
      assets: await this.listAssets(slug),
    };
  }

  async listClients(): Promise<PortalClientBundle[]> {
    if (!fs.existsSync(this.clientsDir)) {
      return [];
    }
    const entries = fs
      .readdirSync(this.clientsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));

    const results: PortalClientBundle[] = [];
    for (const dirName of entries) {
      const slugCheck = slugSchema.safeParse(dirName);
      if (!slugCheck.success) continue;
      const configPath = path.join(this.clientsDir, dirName, 'client.config.json');
      if (!fs.existsSync(configPath)) continue;
      try {
        const bundle = await this.getClient(dirName);
        if (bundle) {
          results.push(bundle);
        }
      } catch {
        // Skip invalid directory in overview listing; validate endpoint reports exact errors
      }
    }
    return results;
  }

  async saveClientConfig(
    clientId: string,
    config: LandscapingClientConfig,
    adminPatch?: Partial<ClientAdminMetadata>
  ): Promise<PortalClientBundle> {
    const slug = assertValidClientSlug(clientId);
    const validation = validateLandscapingClientConfig(config);
    if (!validation.success) {
      const details = validation.issues
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join('; ');
      throw new PortalValidationError(`Invalid client configuration: ${details}`);
    }

    if (validation.data.business.id !== slug || validation.data.website.siteId !== slug) {
      throw new PortalValidationError(
        `Client config business.id ("${validation.data.business.id}") and website.siteId ("${validation.data.website.siteId}") must match "${slug}".`
      );
    }

    const configPath = path.join(this.clientDir(slug), 'client.config.json');
    atomicWriteFile(configPath, `${JSON.stringify(validation.data, null, 2)}\n`);

    const existingMeta = this.readAdminMetaSync(slug);
    const mergedMeta = clientAdminMetadataSchema.parse({
      ...existingMeta,
      ...adminPatch,
      clientId: slug,
      updatedAt: new Date().toISOString(),
    });
    atomicWriteFile(this.metaFilePath(slug), `${JSON.stringify(mergedMeta, null, 2)}\n`);

    return {
      clientId: slug,
      config: validation.data,
      admin: mergedMeta,
      assets: await this.listAssets(slug),
    };
  }

  async updateAdminMetadata(
    clientId: string,
    patch: Partial<ClientAdminMetadata>
  ): Promise<ClientAdminMetadata> {
    const slug = assertValidClientSlug(clientId);
    const existing = this.readAdminMetaSync(slug);
    const next = clientAdminMetadataSchema.parse({
      ...existing,
      ...patch,
      clientId: slug,
      updatedAt: new Date().toISOString(),
    });
    atomicWriteFile(this.metaFilePath(slug), `${JSON.stringify(next, null, 2)}\n`);
    return next;
  }

  async saveAsset(input: SaveAssetInput): Promise<ClientAssetRecord> {
    const validated = validateAndSanitizeAssetUpload(input);
    const clientPublicImagesDir = path.join(this.clientDir(validated.clientId), 'public', 'images');
    const targetPath = confineInside(
      clientPublicImagesDir,
      path.join(clientPublicImagesDir, validated.clientId, validated.category, validated.safeFilename)
    );

    atomicWriteFile(targetPath, validated.bytes);

    const record = clientAssetRecordSchema.parse({
      id: `${validated.category}:${validated.safeFilename}`,
      clientId: validated.clientId,
      category: validated.category,
      filename: validated.safeFilename,
      contentType: validated.contentType,
      sizeBytes: validated.bytes.byteLength,
      storageKey: validated.storageKey,
      publicUrl: validated.publicUrl,
      uploadedAt: new Date().toISOString(),
    });

    const indexPath = this.assetsIndexFilePath(validated.clientId);
    let existing: ClientAssetRecord[] = [];
    if (fs.existsSync(indexPath)) {
      existing = (JSON.parse(fs.readFileSync(indexPath, 'utf8')) as unknown[]).map((item) =>
        clientAssetRecordSchema.parse(item)
      );
    }
    const updated = [record, ...existing.filter((item) => item.id !== record.id)];
    atomicWriteFile(indexPath, `${JSON.stringify(updated, null, 2)}\n`);

    return record;
  }

  async readAsset(
    clientId: string,
    assetPathSegments: string[]
  ): Promise<{ bytes: Uint8Array; contentType: string } | null> {
    const slug = assertValidClientSlug(clientId);
    const safeSegments = sanitizeAssetRelativeSegments(assetPathSegments);
    const imagesRoot = path.join(this.clientDir(slug), 'public', 'images');

    const candidatePrimary = confineInside(
      imagesRoot,
      path.join(imagesRoot, slug, ...safeSegments)
    );
    const candidateLegacy = confineInside(
      imagesRoot,
      path.join(imagesRoot, ...safeSegments)
    );

    const target = fs.existsSync(candidatePrimary) && fs.statSync(candidatePrimary).isFile()
      ? candidatePrimary
      : fs.existsSync(candidateLegacy) && fs.statSync(candidateLegacy).isFile()
        ? candidateLegacy
        : null;

    if (!target) {
      return null;
    }

    return {
      bytes: fs.readFileSync(target),
      contentType: guessContentTypeFromFilename(target),
    };
  }

  async deleteAsset(clientId: string, assetId: string): Promise<boolean> {
    const slug = assertValidClientSlug(clientId);
    const indexPath = this.assetsIndexFilePath(slug);
    if (!fs.existsSync(indexPath)) {
      return false;
    }
    const existing = (JSON.parse(fs.readFileSync(indexPath, 'utf8')) as unknown[]).map((item) =>
      clientAssetRecordSchema.parse(item)
    );
    const target = existing.find((item) => item.id === assetId);
    if (!target || target.clientId !== slug) {
      return false;
    }

    const imagesRoot = path.join(this.clientDir(slug), 'public', 'images');
    const filePath = confineInside(imagesRoot, path.join(imagesRoot, target.storageKey));
    if (fs.existsSync(filePath)) {
      fs.rmSync(filePath, { force: true });
    }

    const remaining = existing.filter((item) => item.id !== assetId);
    atomicWriteFile(indexPath, `${JSON.stringify(remaining, null, 2)}\n`);
    return true;
  }
}

export class CloudflareR2KvStorageAdapter implements PortalStorageAdapter {
  readonly backendName = 'cloudflare-r2-kv' as const;

  constructor(
    private readonly kv: KvNamespaceLike,
    private readonly r2: R2BucketLike
  ) {}

  async getAuthRecord(): Promise<PortalAuthRecord | null> {
    const raw = await this.kv.get('auth:admin', 'text');
    if (!raw) return null;
    return JSON.parse(raw) as PortalAuthRecord;
  }

  async claimAuthRecord(record: PortalAuthRecord): Promise<boolean> {
    const existing = await this.kv.get('auth:admin', 'text');
    if (existing) {
      return false;
    }
    await this.kv.put('auth:admin', JSON.stringify(record));
    return true;
  }

  async updateSessionSecret(sessionSecret: string): Promise<void> {
    const existing = await this.getAuthRecord();
    if (!existing) return;
    await this.kv.put('auth:admin', JSON.stringify({ ...existing, sessionSecret }));
  }

  async listAssets(clientId: string): Promise<ClientAssetRecord[]> {
    const slug = assertValidClientSlug(clientId);
    const raw = await this.kv.get(`client:${slug}:assets`, 'text');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown[];
    return parsed.map((item) => clientAssetRecordSchema.parse(item));
  }

  async getClient(clientId: string): Promise<PortalClientBundle | null> {
    const slug = assertValidClientSlug(clientId);
    const rawConfig = await this.kv.get(`client:${slug}:config`, 'text');
    if (!rawConfig) return null;
    const validation = validateLandscapingClientConfig(JSON.parse(rawConfig));
    if (!validation.success) {
      throw new PortalValidationError(`Invalid stored client config for "${slug}".`);
    }
    const rawMeta = await this.kv.get(`client:${slug}:meta`, 'text');
    const admin = rawMeta
      ? clientAdminMetadataSchema.parse(JSON.parse(rawMeta))
      : buildDefaultAdminMetadata(slug);
    return {
      clientId: slug,
      config: validation.data,
      admin,
      assets: await this.listAssets(slug),
    };
  }

  async listClients(): Promise<PortalClientBundle[]> {
    const listed = await this.kv.list({ prefix: 'client:' });
    const ids = new Set<string>();
    for (const key of listed.keys) {
      const match = /^client:([^:]+):config$/.exec(key.name);
      if (match?.[1]) {
        ids.add(match[1]);
      }
    }
    const bundles: PortalClientBundle[] = [];
    for (const id of [...ids].sort((a, b) => a.localeCompare(b))) {
      const bundle = await this.getClient(id);
      if (bundle) bundles.push(bundle);
    }
    return bundles;
  }

  async saveClientConfig(
    clientId: string,
    config: LandscapingClientConfig,
    adminPatch?: Partial<ClientAdminMetadata>
  ): Promise<PortalClientBundle> {
    const slug = assertValidClientSlug(clientId);
    const validation = validateLandscapingClientConfig(config);
    if (!validation.success) {
      throw new PortalValidationError('Invalid landscaping client configuration.');
    }
    await this.kv.put(`client:${slug}:config`, JSON.stringify(validation.data));
    const admin = await this.updateAdminMetadata(slug, adminPatch ?? {});
    return {
      clientId: slug,
      config: validation.data,
      admin,
      assets: await this.listAssets(slug),
    };
  }

  async updateAdminMetadata(
    clientId: string,
    patch: Partial<ClientAdminMetadata>
  ): Promise<ClientAdminMetadata> {
    const slug = assertValidClientSlug(clientId);
    const rawExisting = await this.kv.get(`client:${slug}:meta`, 'text');
    const existing = rawExisting
      ? clientAdminMetadataSchema.parse(JSON.parse(rawExisting))
      : buildDefaultAdminMetadata(slug);
    const next = clientAdminMetadataSchema.parse({
      ...existing,
      ...patch,
      clientId: slug,
      updatedAt: new Date().toISOString(),
    });
    await this.kv.put(`client:${slug}:meta`, JSON.stringify(next));
    return next;
  }

  async saveAsset(input: SaveAssetInput): Promise<ClientAssetRecord> {
    const validated = validateAndSanitizeAssetUpload(input);
    if (!validated.storageKey.startsWith(`${validated.clientId}/`)) {
      throw new PortalValidationError('Tenant storage prefix mismatch.', 403);
    }

    await this.r2.put(validated.storageKey, validated.bytes, {
      httpMetadata: { contentType: validated.contentType },
    });

    const record = clientAssetRecordSchema.parse({
      id: `${validated.category}:${validated.safeFilename}`,
      clientId: validated.clientId,
      category: validated.category,
      filename: validated.safeFilename,
      contentType: validated.contentType,
      sizeBytes: validated.bytes.byteLength,
      storageKey: validated.storageKey,
      publicUrl: validated.publicUrl,
      uploadedAt: new Date().toISOString(),
    });

    const existing = await this.listAssets(validated.clientId);
    const updated = [record, ...existing.filter((item) => item.id !== record.id)];
    await this.kv.put(`client:${validated.clientId}:assets`, JSON.stringify(updated));
    return record;
  }

  async readAsset(
    clientId: string,
    assetPathSegments: string[]
  ): Promise<{ bytes: Uint8Array; contentType: string } | null> {
    const slug = assertValidClientSlug(clientId);
    const safeSegments = sanitizeAssetRelativeSegments(assetPathSegments);
    const key = `${slug}/${safeSegments.join('/')}`;
    if (!key.startsWith(`${slug}/`)) {
      throw new PortalValidationError('Cross-tenant asset access denied.', 403);
    }
    const obj = await this.r2.get(key);
    if (!obj) return null;
    const buffer = await obj.arrayBuffer();
    return {
      bytes: new Uint8Array(buffer),
      contentType:
        obj.httpMetadata?.contentType ?? guessContentTypeFromFilename(safeSegments.at(-1) ?? ''),
    };
  }

  async deleteAsset(clientId: string, assetId: string): Promise<boolean> {
    const slug = assertValidClientSlug(clientId);
    const existing = await this.listAssets(slug);
    const target = existing.find((item) => item.id === assetId);
    if (!target || target.clientId !== slug || !target.storageKey.startsWith(`${slug}/`)) {
      return false;
    }
    await this.r2.delete(target.storageKey);
    const remaining = existing.filter((item) => item.id !== assetId);
    await this.kv.put(`client:${slug}:assets`, JSON.stringify(remaining));
    return true;
  }
}

export function createPortalStorage(env?: {
  HALDEN_PORTAL_KV?: KvNamespaceLike;
  HALDEN_PORTAL_ASSETS?: R2BucketLike;
  clientsDir?: string;
  portalDataDir?: string;
}): PortalStorageAdapter {
  if (env?.HALDEN_PORTAL_KV && env?.HALDEN_PORTAL_ASSETS) {
    return new CloudflareR2KvStorageAdapter(env.HALDEN_PORTAL_KV, env.HALDEN_PORTAL_ASSETS);
  }
  return new LocalWorkspaceStorageAdapter({
    clientsDir: env?.clientsDir,
    portalDataDir: env?.portalDataDir,
  });
}
