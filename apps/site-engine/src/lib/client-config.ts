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

export function resolveClientsDirectory(explicitClientsDir?: string): string {
  if (explicitClientsDir !== undefined) {
    const trimmed = explicitClientsDir.trim();
    if (!trimmed) {
      throw new Error('Invalid clientsDir: path cannot be empty.');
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

export function resolveClientId(
  explicitClientId?: string,
  env: Record<string, string | undefined> = process.env
): string {
  const rawId = explicitClientId !== undefined ? explicitClientId : env.HALDEN_CLIENT_ID;
  if (typeof rawId !== 'string' || rawId.trim().length === 0) {
    throw new Error(
      'Missing HALDEN_CLIENT_ID. Set HALDEN_CLIENT_ID to a client slug under clients/ (e.g. "oakridge-outdoor").'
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

export function loadClientConfig(
  options: LoadClientConfigOptions = {}
): SupportedClientConfig {
  const clientId = resolveClientId(options.clientId, options.env);
  const clientsDir = resolveClientsDirectory(options.clientsDir);
  const configPath = path.join(clientsDir, clientId, CLIENT_CONFIG_FILENAME);

  if (!fs.existsSync(configPath)) {
    throw new Error(
      `Client configuration file not found for "${clientId}" at "${configPath}".`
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

  return validation.data;
}
