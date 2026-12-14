import fs from 'node:fs';
import path from 'node:path';
import { slugSchema, validateClientConfig } from '@halden-studio/config-schema';
import {
  US_LANDSCAPING_INDUSTRY_ID,
  validateLandscapingClientConfig,
  type LandscapingClientConfig,
} from '@halden-studio/industries';

export type SupportedClientConfig = LandscapingClientConfig;

export interface LoadClientConfigOptions {
  clientId?: string;
  clientsDir?: string;
  env?: Record<string, string | undefined>;
}

export interface DiscoveredClientSummary {
  clientId: string;
  configPath: string;
  publicDir: string | null;
  industry: string;
  displayName: string;
  primaryDomain: string;
}

export interface ClientRegistryValidationReport {
  clientsDir: string;
  validClients: DiscoveredClientSummary[];
  errors: Array<{ clientId: string; message: string }>;
}

const CLIENT_CONFIG_FILENAME = 'client.config.json';

function findClientsDirectoryFrom(startDir: string): string | null {
  let current = path.resolve(startDir);
  for (let depth = 0; depth < 8; depth += 1) {
    const candidate = path.join(current, 'clients');
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return null;
}

export function resolveClientsDirectory(
  explicitClientsDir?: string,
  env: Record<string, string | undefined> = process.env
): string {
  const candidateDir =
    explicitClientsDir !== undefined ? explicitClientsDir : env.HALDEN_CLIENTS_DIR;

  if (candidateDir !== undefined) {
    const trimmed = candidateDir.trim();
    if (!trimmed) {
      throw new Error('Invalid clients directory: path cannot be empty.');
    }
    const resolved = path.resolve(trimmed);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Clients directory does not exist at "${resolved}".`);
    }
    return resolved;
  }

  const fromCwd = findClientsDirectoryFrom(process.cwd());
  if (fromCwd) {
    return fromCwd;
  }

  if (typeof __dirname === 'string') {
    const fromModule = findClientsDirectoryFrom(__dirname);
    if (fromModule) {
      return fromModule;
    }
  }

  throw new Error(
    'Unable to locate the monorepo "clients/" directory from current working directory.'
  );
}

export function listClientIds(
  options: Pick<LoadClientConfigOptions, 'clientsDir' | 'env'> = {}
): string[] {
  const clientsDir = resolveClientsDirectory(options.clientsDir, options.env);
  const entries = fs.readdirSync(clientsDir, { withFileTypes: true });
  const ids: string[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) {
      continue;
    }
    if (!entry.isDirectory()) {
      continue;
    }
    ids.push(entry.name);
  }

  return ids.sort((a, b) => a.localeCompare(b));
}

export function resolveClientId(
  explicitClientId?: string,
  env: Record<string, string | undefined> = process.env
): string {
  const rawId = explicitClientId !== undefined ? explicitClientId : env.HALDEN_CLIENT_ID;
  if (typeof rawId !== 'string' || rawId.trim().length === 0) {
    throw new Error(
      'Missing HALDEN_CLIENT_ID. Set HALDEN_CLIENT_ID to a valid client slug under clients/.'
    );
  }

  const normalized = rawId.trim();
  const slugResult = slugSchema.safeParse(normalized);
  if (!slugResult.success) {
    const reason = slugResult.error.issues[0]?.message ?? 'Invalid client identifier format';
    throw new Error(`Invalid HALDEN_CLIENT_ID "${normalized}": ${reason}`);
  }

  return slugResult.data;
}

function confinePathInsideDirectory(baseDir: string, targetPath: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)
  ) {
    throw new Error(
      `Refusing to read path "${resolvedTarget}" outside clients directory "${resolvedBase}".`
    );
  }
  return resolvedTarget;
}

export function loadClientConfig(
  options: LoadClientConfigOptions = {}
): SupportedClientConfig {
  const clientId = resolveClientId(options.clientId, options.env);
  const clientsDir = resolveClientsDirectory(options.clientsDir, options.env);
  const clientRoot = confinePathInsideDirectory(
    clientsDir,
    path.join(clientsDir, clientId)
  );
  const configPath = confinePathInsideDirectory(
    clientRoot,
    path.join(clientRoot, CLIENT_CONFIG_FILENAME)
  );

  if (!fs.existsSync(configPath)) {
    const available = listClientIds({ clientsDir, env: options.env });
    const hint =
      available.length > 0
        ? ` Available client directories: ${available.join(', ')}.`
        : '';
    throw new Error(
      `Client configuration file not found for "${clientId}" at "${configPath}".${hint}`
    );
  }

  let rawContent: string;
  try {
    rawContent = fs.readFileSync(configPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Failed to read client configuration for "${clientId}" at "${configPath}": ${message}`
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawContent);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Malformed JSON in client configuration for "${clientId}" at "${configPath}": ${message}`
    );
  }

  if (typeof parsedJson !== 'object' || parsedJson === null || Array.isArray(parsedJson)) {
    throw new Error(
      `Invalid client configuration for "${clientId}": root JSON value must be an object.`
    );
  }

  const candidateIndustry = (
    parsedJson as { business?: { industry?: unknown } }
  ).business?.industry;

  if (
    typeof candidateIndustry === 'string' &&
    candidateIndustry.trim().length > 0 &&
    candidateIndustry !== US_LANDSCAPING_INDUSTRY_ID
  ) {
    const baseValidation = validateClientConfig(parsedJson);
    if (!baseValidation.success) {
      const details = baseValidation.issues
        .map((issue) => `- ${issue.path}: ${issue.message}`)
        .join('\n');
      throw new Error(`Invalid client configuration for "${clientId}":\n${details}`);
    }
    throw new Error(
      `Unsupported client industry "${candidateIndustry}" for "${clientId}". Supported industries: ${US_LANDSCAPING_INDUSTRY_ID}.`
    );
  }

  const validation = validateLandscapingClientConfig(parsedJson);
  if (!validation.success) {
    const details = validation.issues
      .map((issue) => `- ${issue.path}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid client configuration for "${clientId}":\n${details}`);
  }

  if (validation.data.business.id !== clientId) {
    throw new Error(
      `Client configuration directory "${clientId}" does not match business.id "${validation.data.business.id}".`
    );
  }

  if (validation.data.website.siteId !== clientId) {
    throw new Error(
      `Client configuration directory "${clientId}" does not match website.siteId "${validation.data.website.siteId}".`
    );
  }

  return validation.data;
}

export function validateAllClientConfigs(
  options: Pick<LoadClientConfigOptions, 'clientsDir' | 'env'> = {}
): ClientRegistryValidationReport {
  const clientsDir = resolveClientsDirectory(options.clientsDir, options.env);
  const entries = fs.readdirSync(clientsDir, { withFileTypes: true });
  const validClients: DiscoveredClientSummary[] = [];
  const errors: Array<{ clientId: string; message: string }> = [];

  const seenBusinessIds = new Map<string, string>();
  const seenSiteIds = new Map<string, string>();
  const seenNormalizedSlugs = new Map<string, string>();
  const seenPrimaryDomains = new Map<string, string>();

  const sortedEntries = [...entries].sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of sortedEntries) {
    if (entry.name.startsWith('.')) {
      continue;
    }

    if (!entry.isDirectory()) {
      errors.push({
        clientId: entry.name,
        message: `Unexpected non-directory file "${entry.name}" inside clients/.`,
      });
      continue;
    }

    const dirName = entry.name;
    const normalizedSlug = dirName.toLowerCase();
    const existingSlugDir = seenNormalizedSlugs.get(normalizedSlug);
    if (existingSlugDir) {
      errors.push({
        clientId: dirName,
        message: `Duplicate client directory identifier "${dirName}" conflicts with "${existingSlugDir}".`,
      });
      continue;
    }
    seenNormalizedSlugs.set(normalizedSlug, dirName);

    const slugValidation = slugSchema.safeParse(dirName);
    if (!slugValidation.success) {
      errors.push({
        clientId: dirName,
        message: `Invalid client directory name "${dirName}": must be a lowercase slug.`,
      });
      continue;
    }

    try {
      const config = loadClientConfig({
        clientId: dirName,
        clientsDir,
        env: options.env,
      });

      const dupBusinessDir = seenBusinessIds.get(config.business.id);
      if (dupBusinessDir) {
        errors.push({
          clientId: dirName,
          message: `Duplicate business.id "${config.business.id}" (already claimed by "${dupBusinessDir}").`,
        });
        continue;
      }
      seenBusinessIds.set(config.business.id, dirName);

      const dupSiteDir = seenSiteIds.get(config.website.siteId);
      if (dupSiteDir) {
        errors.push({
          clientId: dirName,
          message: `Duplicate website.siteId "${config.website.siteId}" (already claimed by "${dupSiteDir}").`,
        });
        continue;
      }
      seenSiteIds.set(config.website.siteId, dirName);

      const normalizedDomain = config.website.primaryDomain.toLowerCase();
      const dupDomainDir = seenPrimaryDomains.get(normalizedDomain);
      if (dupDomainDir) {
        errors.push({
          clientId: dirName,
          message: `Duplicate website.primaryDomain "${config.website.primaryDomain}" (already claimed by "${dupDomainDir}").`,
        });
        continue;
      }
      seenPrimaryDomains.set(normalizedDomain, dirName);

      const publicCandidate = path.join(clientsDir, dirName, 'public');
      validClients.push({
        clientId: dirName,
        configPath: path.join(clientsDir, dirName, CLIENT_CONFIG_FILENAME),
        publicDir:
          fs.existsSync(publicCandidate) && fs.statSync(publicCandidate).isDirectory()
            ? publicCandidate
            : null,
        industry: config.business.industry,
        displayName: config.business.displayName,
        primaryDomain: config.website.primaryDomain,
      });
    } catch (error) {
      errors.push({
        clientId: dirName,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return {
    clientsDir,
    validClients,
    errors,
  };
}
