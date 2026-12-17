import {
  clientAdminMetadataSchema,
  clientAssetCategorySchema,
  formatZodIssues,
} from '@halden-studio/config-schema';
import {
  generateGeneralClientConfig,
  generateLandscapingClientConfig,
  US_LANDSCAPING_INDUSTRY_ID,
  validateGeneralOnboardingInput,
  validateLandscapingOnboardingInput,
  validateSupportedClientConfig,
  type AnyClientConfig,
  type GeneralOnboardingInput,
  type LandscapingOnboardingInput,
} from '@halden-studio/industries';
import {
  authenticateAdminLogin,
  buildSessionCookieHeader,
  claimInitialAdminPassword,
  getAdminAuthStatus,
  requireAdminRequest,
  verifySameOriginCsrf,
} from './auth';
import {
  buildClientStaticExport,
  deployClientToCloudflare,
  resolveExpectedPreviewRoutes,
  validateClientBundle,
} from './deployer';
import {
  removeAssetUrlFromConfig,
  replaceAssetUrlInConfig,
} from './asset-refs';
import {
  PortalValidationError,
  assertValidClientSlug,
  createPortalStorage,
  type PortalStorageAdapter,
} from './storage';

export interface HandlerDeps {
  storage?: PortalStorageAdapter;
  env?: Record<string, string | undefined>;
}

function getStorage(deps?: HandlerDeps): PortalStorageAdapter {
  return deps?.storage ?? createPortalStorage();
}

function getEnv(deps?: HandlerDeps): Record<string, string | undefined> {
  return deps?.env ?? process.env;
}

async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new PortalValidationError('Invalid JSON request body.', 400);
  }
}

export async function handleAuthStatus(
  request: Request,
  deps?: HandlerDeps
): Promise<Response> {
  const status = await getAdminAuthStatus(request, getStorage(deps), getEnv(deps));
  return Response.json(status);
}

export async function handleAuthClaim(
  request: Request,
  deps?: HandlerDeps
): Promise<Response> {
  if (!verifySameOriginCsrf(request)) {
    return Response.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  try {
    const body = (await parseJsonBody(request)) as { password?: unknown };
    const password = typeof body?.password === 'string' ? body.password : '';
    const result = await claimInitialAdminPassword(
      password,
      getStorage(deps),
      getEnv(deps)
    );
    if ('error' in result) {
      return Response.json({ error: result.error }, { status: result.status });
    }
    return Response.json(
      { ok: true },
      {
        status: 201,
        headers: {
          'Set-Cookie': buildSessionCookieHeader(request, result.token),
        },
      }
    );
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Failed to claim administrator access.' }, { status: 500 });
  }
}

export async function handleAuthLogin(
  request: Request,
  deps?: HandlerDeps
): Promise<Response> {
  if (!verifySameOriginCsrf(request)) {
    return Response.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  try {
    const body = (await parseJsonBody(request)) as { password?: unknown };
    const password = typeof body?.password === 'string' ? body.password : '';
    const result = await authenticateAdminLogin(password, getStorage(deps), getEnv(deps));
    if ('error' in result) {
      return Response.json({ error: result.error }, { status: result.status });
    }
    return Response.json(
      { ok: true },
      {
        status: 200,
        headers: {
          'Set-Cookie': buildSessionCookieHeader(request, result.token),
        },
      }
    );
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Login failed.' }, { status: 500 });
  }
}

export async function handleAuthLogout(request: Request): Promise<Response> {
  if (!verifySameOriginCsrf(request)) {
    return Response.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildSessionCookieHeader(request, '', true),
      },
    }
  );
}

export async function handleListClients(
  request: Request,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  const bundles = await storage.listClients();
  return Response.json({
    storageBackend: storage.backendName,
    clients: bundles.map((bundle) => ({
      ...bundle,
      previewRoutes: resolveExpectedPreviewRoutes(bundle.config),
    })),
  });
}

export async function handleCreateClient(
  request: Request,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const body = (await parseJsonBody(request)) as {
      onboarding?: unknown;
      config?: unknown;
      packageTier?: unknown;
      paymentStatus?: unknown;
      paymentNotes?: unknown;
      cloudflareProjectName?: unknown;
    };

    let config: AnyClientConfig;
    if (body?.config) {
      const check = validateSupportedClientConfig(body.config);
      if (!check.success) {
        return Response.json(
          { error: 'Client configuration validation failed.', issues: check.issues },
          { status: 400 }
        );
      }
      config = check.data;
    } else {
      const rawOnboarding = (
        typeof (body?.onboarding ?? body) === 'object' && (body?.onboarding ?? body) !== null
          ? (body?.onboarding ?? body)
          : {}
      ) as Record<string, unknown>;
      const requestedIndustry =
        typeof rawOnboarding.industry === 'string' && rawOnboarding.industry.trim().length > 0
          ? rawOnboarding.industry.trim()
          : US_LANDSCAPING_INDUSTRY_ID;
      const requestedProjectType =
        typeof rawOnboarding.projectType === 'string' ? rawOnboarding.projectType.trim() : 'website';

      if (
        requestedIndustry === US_LANDSCAPING_INDUSTRY_ID &&
        requestedProjectType !== 'web-application'
      ) {
        const check = validateLandscapingOnboardingInput({
          ...rawOnboarding,
          industry: requestedIndustry,
        });
        if (!check.success) {
          return Response.json(
            { error: 'Onboarding input validation failed.', issues: check.issues },
            { status: 400 }
          );
        }
        config = generateLandscapingClientConfig({
          ...rawOnboarding,
          industry: requestedIndustry,
        } as LandscapingOnboardingInput);
      } else {
        const check = validateGeneralOnboardingInput({
          ...rawOnboarding,
          industry: requestedIndustry,
        });
        if (!check.success) {
          return Response.json(
            { error: 'Onboarding input validation failed.', issues: check.issues },
            { status: 400 }
          );
        }
        config = generateGeneralClientConfig({
          ...rawOnboarding,
          industry: requestedIndustry,
        } as GeneralOnboardingInput);
      }
    }

    const clientId = config.business.id;
    const existing = await storage.getClient(clientId);
    if (existing) {
      return Response.json(
        { error: `A client with ID "${clientId}" already exists.` },
        { status: 409 }
      );
    }

    const allClients = await storage.listClients();
    const domainCollision = allClients.find(
      (item) =>
        item.config.website.primaryDomain.toLowerCase() ===
        config.website.primaryDomain.toLowerCase()
    );
    if (domainCollision) {
      return Response.json(
        {
          error: `Primary domain "${config.website.primaryDomain}" is already assigned to "${domainCollision.clientId}".`,
        },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const adminMeta = clientAdminMetadataSchema.safeParse({
      clientId,
      packageTier: body?.packageTier ?? 'starter',
      paymentStatus: body?.paymentStatus ?? 'pending',
      paymentNotes: typeof body?.paymentNotes === 'string' ? body.paymentNotes : undefined,
      deploymentStatus: 'draft',
      cloudflareProjectName:
        typeof body?.cloudflareProjectName === 'string' && body.cloudflareProjectName.trim()
          ? body.cloudflareProjectName.trim()
          : clientId,
      createdAt: now,
      updatedAt: now,
    });
    if (!adminMeta.success) {
      return Response.json(
        {
          error: 'Invalid package or payment metadata.',
          issues: formatZodIssues(adminMeta.error),
        },
        { status: 400 }
      );
    }

    const saved = await storage.saveClientConfig(clientId, config, adminMeta.data);
    return Response.json(
      {
        client: {
          ...saved,
          previewRoutes: resolveExpectedPreviewRoutes(saved.config),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to create client.' },
      { status: 500 }
    );
  }
}

export async function handleGetClient(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const bundle = await storage.getClient(slug);
    if (!bundle) {
      return Response.json({ error: `Client "${slug}" not found.` }, { status: 404 });
    }
    const validation = await validateClientBundle(bundle, storage);
    return Response.json({
      client: {
        ...bundle,
        previewRoutes: resolveExpectedPreviewRoutes(bundle.config),
      },
      validation,
    });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Failed to load client.' }, { status: 500 });
  }
}

export async function handleUpdateClient(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const existing = await storage.getClient(slug);
    if (!existing) {
      return Response.json({ error: `Client "${slug}" not found.` }, { status: 404 });
    }

    const body = (await parseJsonBody(request)) as {
      config?: unknown;
      onboarding?: unknown;
      admin?: Record<string, unknown>;
    };

    let nextConfig: AnyClientConfig = existing.config;
    if (body?.config) {
      const check = validateSupportedClientConfig(body.config);
      if (!check.success) {
        return Response.json(
          { error: 'Invalid client configuration.', issues: check.issues },
          { status: 400 }
        );
      }
      if (check.data.business.id !== slug || check.data.website.siteId !== slug) {
        return Response.json(
          { error: `business.id and website.siteId must remain "${slug}".` },
          { status: 400 }
        );
      }
      nextConfig = check.data;
    } else if (body?.onboarding) {
      const rawOnboarding = (
        typeof body.onboarding === 'object' && body.onboarding !== null ? body.onboarding : {}
      ) as Record<string, unknown>;
      const requestedIndustry =
        typeof rawOnboarding.industry === 'string' && rawOnboarding.industry.trim().length > 0
          ? rawOnboarding.industry.trim()
          : existing.config.business.industry;
      const requestedProjectType =
        typeof rawOnboarding.projectType === 'string' && rawOnboarding.projectType.trim().length > 0
          ? rawOnboarding.projectType.trim()
          : existing.config.business.projectType ?? 'website';

      if (
        requestedIndustry === US_LANDSCAPING_INDUSTRY_ID &&
        requestedProjectType !== 'web-application'
      ) {
        const check = validateLandscapingOnboardingInput({
          ...rawOnboarding,
          industry: requestedIndustry,
          clientId: slug,
        });
        if (!check.success) {
          return Response.json(
            { error: 'Invalid onboarding fields.', issues: check.issues },
            { status: 400 }
          );
        }
        nextConfig = generateLandscapingClientConfig(check.data);
      } else {
        const check = validateGeneralOnboardingInput({
          ...rawOnboarding,
          industry: requestedIndustry,
          projectType: requestedProjectType,
          clientId: slug,
        });
        if (!check.success) {
          return Response.json(
            { error: 'Invalid onboarding fields.', issues: check.issues },
            { status: 400 }
          );
        }
        nextConfig = generateGeneralClientConfig(check.data);
      }
    }

    const allClients = await storage.listClients();
    const domainCollision = allClients.find(
      (item) =>
        item.clientId !== slug &&
        item.config.website.primaryDomain.toLowerCase() ===
          nextConfig.website.primaryDomain.toLowerCase()
    );
    if (domainCollision) {
      return Response.json(
        {
          error: `Primary domain "${nextConfig.website.primaryDomain}" is already assigned to "${domainCollision.clientId}".`,
        },
        { status: 409 }
      );
    }

    let adminPatch: Record<string, unknown> = {};
    if (body?.admin) {
      const parsedPatch = clientAdminMetadataSchema
        .partial()
        .safeParse({ ...body.admin, clientId: slug });
      if (!parsedPatch.success) {
        return Response.json(
          {
            error: 'Invalid admin billing or deployment metadata.',
            issues: formatZodIssues(parsedPatch.error),
          },
          { status: 400 }
        );
      }
      adminPatch = {
        packageTier: parsedPatch.data.packageTier,
        paymentStatus: parsedPatch.data.paymentStatus,
        paymentNotes: parsedPatch.data.paymentNotes,
        cloudflareProjectName: parsedPatch.data.cloudflareProjectName,
      };
    }

    const saved = await storage.saveClientConfig(slug, nextConfig, adminPatch);
    const validation = await validateClientBundle(saved, storage);
    return Response.json({
      client: {
        ...saved,
        previewRoutes: resolveExpectedPreviewRoutes(saved.config),
      },
      validation,
    });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to update client.' },
      { status: 500 }
    );
  }
}

export async function handleListAssets(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const bundle = await storage.getClient(slug);
    if (!bundle) {
      return Response.json({ error: `Client "${slug}" not found.` }, { status: 404 });
    }
    return Response.json({ assets: bundle.assets });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Failed to list client assets.' }, { status: 500 });
  }
}

export async function handleUploadAsset(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const bundle = await storage.getClient(slug);
    if (!bundle) {
      return Response.json({ error: `Client "${slug}" not found.` }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const rawCategory = String(formData.get('category') ?? 'other');
    const rawReplaceAssetId = formData.get('replaceAssetId');
    const replaceAssetId =
      typeof rawReplaceAssetId === 'string' && rawReplaceAssetId.trim().length > 0
        ? rawReplaceAssetId.trim()
        : undefined;

    const categoryCheck = clientAssetCategorySchema.safeParse(rawCategory);
    if (!categoryCheck.success) {
      return Response.json({ error: `Invalid asset category "${rawCategory}".` }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return Response.json({ error: 'Missing uploaded file field.' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const record = await storage.saveAsset({
      clientId: slug,
      category: categoryCheck.data,
      filename: file.name || 'upload.png',
      contentType: file.type,
      bytes,
    });

    if (replaceAssetId) {
      const oldAsset = bundle.assets.find((item) => item.id === replaceAssetId);
      if (oldAsset) {
        const replaced = replaceAssetUrlInConfig(
          bundle.config,
          oldAsset.publicUrl,
          record.publicUrl
        );
        if (replaced.changed) {
          await storage.saveClientConfig(slug, replaced.config);
        }
        if (!oldAsset.id.startsWith('existing:') && oldAsset.id !== record.id) {
          await storage.deleteAsset(slug, oldAsset.id);
        }
      }
    }

    const latest = await storage.getClient(slug);
    return Response.json(
      {
        asset: record,
        client: latest
          ? {
              ...latest,
              previewRoutes: resolveExpectedPreviewRoutes(latest.config),
            }
          : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: error instanceof Error ? error.message : 'Asset upload failed.' },
      { status: 500 }
    );
  }
}

export async function handleDeleteAsset(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const url = new URL(request.url);
    const assetId = url.searchParams.get('assetId')?.trim();
    if (!assetId) {
      return Response.json({ error: 'Missing assetId query parameter.' }, { status: 400 });
    }

    const bundle = await storage.getClient(slug);
    const targetAsset = bundle?.assets.find((item) => item.id === assetId);

    const deleted = await storage.deleteAsset(slug, assetId);
    if (!deleted) {
      return Response.json({ error: 'Asset not found.' }, { status: 404 });
    }

    if (bundle && targetAsset) {
      const cleaned = removeAssetUrlFromConfig(bundle.config, targetAsset.publicUrl);
      if (cleaned.changed) {
        await storage.saveClientConfig(slug, cleaned.config);
      }
    }

    const latest = await storage.getClient(slug);
    return Response.json({
      ok: true,
      client: latest
        ? {
            ...latest,
            previewRoutes: resolveExpectedPreviewRoutes(latest.config),
          }
        : undefined,
    });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Failed to delete asset.' }, { status: 500 });
  }
}

export async function handleReadAsset(
  request: Request,
  clientId: string,
  assetPathSegments: string[],
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const found = await storage.readAsset(slug, assetPathSegments);
    if (!found) {
      return Response.json({ error: 'Asset not found.' }, { status: 404 });
    }

    const headers: Record<string, string> = {
      'Content-Type': found.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300',
    };
    if (found.contentType === 'image/svg+xml') {
      headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'";
    }

    return new Response(Buffer.from(found.bytes), { status: 200, headers });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Failed to read asset.' }, { status: 500 });
  }
}

export async function handleValidateClient(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const bundle = await storage.getClient(slug);
    if (!bundle) {
      return Response.json({ error: `Client "${slug}" not found.` }, { status: 404 });
    }
    const report = await validateClientBundle(bundle, storage);
    return Response.json({ validation: report });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Validation failed.' }, { status: 500 });
  }
}

export async function handleBuildClient(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const result = await buildClientStaticExport(slug, storage);
    return Response.json({ build: result });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: error instanceof Error ? error.message : 'Static build failed.' },
      { status: 400 }
    );
  }
}

export async function handleDeployClient(
  request: Request,
  clientId: string,
  deps?: HandlerDeps
): Promise<Response> {
  const storage = getStorage(deps);
  const auth = await requireAdminRequest(request, storage, getEnv(deps));
  if (auth instanceof Response) return auth;

  try {
    const slug = assertValidClientSlug(clientId);
    const body = (await parseJsonBody(request)) as { approved?: unknown };
    const approved = body?.approved === true;
    const result = await deployClientToCloudflare(slug, approved, storage, getEnv(deps));

    const statusCode =
      result.code === 'DEPLOYED'
        ? 200
        : result.code === 'CLOUDFLARE_CREDENTIALS_MISSING'
          ? 503
          : result.code === 'DEPLOY_FAILED'
            ? 502
            : 400;

    return Response.json({ deploy: result, error: result.deployed ? undefined : result.message }, { status: statusCode });
  } catch (error) {
    if (error instanceof PortalValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: error instanceof Error ? error.message : 'Deployment failed.' },
      { status: 500 }
    );
  }
}
