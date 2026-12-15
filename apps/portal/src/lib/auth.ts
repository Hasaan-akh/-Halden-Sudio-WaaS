import type { PortalAuthRecord, PortalStorageAdapter } from './storage';

export const ADMIN_SESSION_COOKIE_NAME = 'halden_admin_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const PBKDF2_ITERATIONS = 100_000;

export type AdminAuthStatus =
  | {
      mode: 'env-configured' | 'claimed';
      needsClaim: false;
      authenticated: boolean;
    }
  | {
      mode: 'unclaimed';
      needsClaim: true;
      authenticated: boolean;
    };

export interface AdminSessionClaims {
  sub: 'halden-admin';
  iat: number;
  exp: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    value.length + ((4 - (value.length % 4)) % 4),
    '='
  );
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy);
  return new Uint8Array(digest);
}

export function generateRandomSecretBase64Url(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function hashPasswordPbkdf2(password: string): Promise<string> {
  if (password.length < 12) {
    throw new Error('Administrator passphrase must be at least 12 characters long.');
  }
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);

  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const hash = new Uint8Array(derivedBits);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(hash)}`;
}

export async function verifyPbkdf2Password(
  password: string,
  encodedHash: string
): Promise<boolean> {
  const parts = encodedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return false;
  }
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 1_000_000) {
    return false;
  }

  const salt = fromBase64Url(parts[2]!);
  const expectedHash = fromBase64Url(parts[3]!);

  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    expectedHash.length * 8
  );

  return constantTimeEqual(new Uint8Array(derivedBits), expectedHash);
}

async function resolveSessionSigningSecret(
  storage: PortalStorageAdapter,
  env: Record<string, string | undefined> = process.env
): Promise<string | null> {
  const envSecret = env.HALDEN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  const authRecord = await storage.getAuthRecord();
  if (authRecord?.sessionSecret) {
    return authRecord.sessionSecret;
  }
  // If password is supplied via env without HALDEN_SESSION_SECRET, derive an instance secret
  // hashed from the configured credential + fixed domain context (never exposed).
  const envPass = env.HALDEN_ADMIN_PASSWORD_HASH?.trim() || env.HALDEN_ADMIN_PASSWORD?.trim();
  if (envPass) {
    const derived = await sha256(encoder.encode(`halden-portal-session:${envPass}`));
    return toBase64Url(derived);
  }
  return null;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signAdminSessionToken(
  secret: string,
  ttlSeconds = SESSION_TTL_SECONDS
): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const claims: AdminSessionClaims = {
    sub: 'halden-admin',
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(claims)));
  const key = await importHmacKey(secret);
  const signature = await globalThis.crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(payloadB64)
  );
  return `${payloadB64}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifyAdminSessionToken(
  token: string,
  secret: string
): Promise<AdminSessionClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) {
    return null;
  }

  try {
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      new Uint8Array(sigBytes),
      encoder.encode(payloadB64)
    );
    if (!valid) {
      return null;
    }

    const claims = JSON.parse(
      decoder.decode(fromBase64Url(payloadB64))
    ) as AdminSessionClaims;
    if (claims.sub !== 'halden-admin') {
      return null;
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof claims.exp !== 'number' || claims.exp <= nowSec) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function extractSessionTokenFromRequest(request: Request): {
  token: string | null;
  viaCookie: boolean;
} {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      return { token, viaCookie: false };
    }
  }

  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const [rawName, ...rest] = part.trim().split('=');
      if (rawName === ADMIN_SESSION_COOKIE_NAME) {
        const value = rest.join('=').trim();
        if (value) {
          return { token: decodeURIComponent(value), viaCookie: true };
        }
      }
    }
  }

  return { token: null, viaCookie: false };
}

export function verifySameOriginCsrf(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const origin = request.headers.get('origin');
  if (!origin) {
    return true;
  }

  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!host) {
    return false;
  }

  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export async function getAdminAuthStatus(
  request: Request | null,
  storage: PortalStorageAdapter,
  env: Record<string, string | undefined> = process.env
): Promise<AdminAuthStatus> {
  const envConfigured = Boolean(
    env.HALDEN_ADMIN_PASSWORD_HASH?.trim() || env.HALDEN_ADMIN_PASSWORD?.trim()
  );
  const authRecord = envConfigured ? null : await storage.getAuthRecord();
  const mode: AdminAuthStatus['mode'] = envConfigured
    ? 'env-configured'
    : authRecord
      ? 'claimed'
      : 'unclaimed';

  let authenticated = false;
  if (request && mode !== 'unclaimed') {
    const { token } = extractSessionTokenFromRequest(request);
    if (token) {
      const secret = await resolveSessionSigningSecret(storage, env);
      if (secret) {
        authenticated = Boolean(await verifyAdminSessionToken(token, secret));
      }
    }
  }

  if (mode === 'unclaimed') {
    return { mode: 'unclaimed', needsClaim: true, authenticated: false };
  }

  return { mode, needsClaim: false, authenticated };
}

export async function claimInitialAdminPassword(
  password: string,
  storage: PortalStorageAdapter,
  env: Record<string, string | undefined> = process.env
): Promise<{ token: string } | { error: string; status: number }> {
  if (env.HALDEN_ADMIN_PASSWORD_HASH?.trim() || env.HALDEN_ADMIN_PASSWORD?.trim()) {
    return {
      error: 'Administrator password is already managed by environment configuration.',
      status: 409,
    };
  }

  if (password.length < 12) {
    return {
      error: 'Passphrase must be at least 12 characters long.',
      status: 400,
    };
  }

  const passwordHash = await hashPasswordPbkdf2(password);
  const sessionSecret = env.HALDEN_SESSION_SECRET?.trim() || generateRandomSecretBase64Url(32);
  const record: PortalAuthRecord = {
    passwordHash,
    sessionSecret,
    claimedAt: new Date().toISOString(),
  };

  const claimed = await storage.claimAuthRecord(record);
  if (!claimed) {
    return {
      error: 'Administrator access has already been claimed.',
      status: 409,
    };
  }

  const token = await signAdminSessionToken(sessionSecret);
  return { token };
}

export async function authenticateAdminLogin(
  password: string,
  storage: PortalStorageAdapter,
  env: Record<string, string | undefined> = process.env
): Promise<{ token: string } | { error: string; status: number }> {
  if (!password) {
    return { error: 'Passphrase is required.', status: 400 };
  }

  const envHash = env.HALDEN_ADMIN_PASSWORD_HASH?.trim();
  const envPlain = env.HALDEN_ADMIN_PASSWORD?.trim();

  let passwordMatches = false;
  if (envHash) {
    passwordMatches = await verifyPbkdf2Password(password, envHash);
  } else if (envPlain) {
    const [a, b] = await Promise.all([
      sha256(encoder.encode(password)),
      sha256(encoder.encode(envPlain)),
    ]);
    passwordMatches = constantTimeEqual(a, b);
  } else {
    const record = await storage.getAuthRecord();
    if (!record) {
      return {
        error: 'Administrator account has not been claimed yet.',
        status: 409,
      };
    }
    passwordMatches = await verifyPbkdf2Password(password, record.passwordHash);
  }

  if (!passwordMatches) {
    return { error: 'Invalid administrator credentials.', status: 401 };
  }

  const secret = await resolveSessionSigningSecret(storage, env);
  if (!secret) {
    return { error: 'Session signing secret is unavailable.', status: 500 };
  }

  const token = await signAdminSessionToken(secret);
  return { token };
}

export async function requireAdminRequest(
  request: Request,
  storage: PortalStorageAdapter,
  env: Record<string, string | undefined> = process.env
): Promise<AdminSessionClaims | Response> {
  const { token, viaCookie } = extractSessionTokenFromRequest(request);
  if (!token) {
    return Response.json(
      { error: 'Authentication required.' },
      { status: 401 }
    );
  }

  if (viaCookie && !verifySameOriginCsrf(request)) {
    return Response.json(
      { error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  const secret = await resolveSessionSigningSecret(storage, env);
  if (!secret) {
    return Response.json(
      { error: 'Administrator authentication is not initialized.' },
      { status: 401 }
    );
  }

  const claims = await verifyAdminSessionToken(token, secret);
  if (!claims) {
    return Response.json(
      { error: 'Invalid or expired administrator session.' },
      { status: 401 }
    );
  }

  return claims;
}

export function buildSessionCookieHeader(request: Request, token: string, clear = false): string {
  const proto = request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol.replace(':', '');
  const isHttps = proto === 'https';
  const maxAge = clear ? 0 : SESSION_TTL_SECONDS;
  const value = clear ? '' : encodeURIComponent(token);
  const flags = [
    `${ADMIN_SESSION_COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) {
    flags.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    flags.push('SameSite=Lax');
  }
  return flags.join('; ');
}
