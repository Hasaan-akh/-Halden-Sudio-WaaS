import {
  buildLeadDispatchPayload,
  parseLeadSubmission,
  unconfiguredLeadEmailAdapter,
  type LeadEmailAdapter,
} from '../../src/lib/lead-capture';

export interface PagesFunctionContext {
  request: Request;
  env: Record<string, string | undefined>;
  emailAdapter?: LeadEmailAdapter;
}

const MAX_REQUEST_BYTES = 32_768;
const OUTBOUND_TIMEOUT_MS = 8_000;

const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: JSON_HEADERS,
  });
}

async function verifyTurnstileToken(
  token: string | undefined,
  secret: string,
  remoteIp: string | null
): Promise<boolean> {
  if (!token) {
    return false;
  }

  const formData = new URLSearchParams({
    secret,
    response: token,
  });
  if (remoteIp) {
    formData.set('remoteip', remoteIp);
  }

  try {
    const verification = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
        signal: AbortSignal.timeout(OUTBOUND_TIMEOUT_MS),
      }
    );

    if (!verification.ok) {
      return false;
    }

    const result = (await verification.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

export async function onRequestPost(
  context: PagesFunctionContext
): Promise<Response> {
  const contentType = context.request.headers.get('Content-Type');
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      { ok: false, error: 'Unsupported Content-Type. Expected application/json.' },
      415
    );
  }

  let rawText: string;
  try {
    rawText = await context.request.text();
  } catch {
    return jsonResponse(
      { ok: false, error: 'Unable to read request body.' },
      400
    );
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_REQUEST_BYTES) {
    return jsonResponse(
      { ok: false, error: 'Request payload exceeds maximum allowed size.' },
      413
    );
  }

  let rawBody: unknown;
  try {
    rawBody = JSON.parse(rawText);
  } catch {
    return jsonResponse(
      { ok: false, error: 'Request body must be valid JSON.' },
      400
    );
  }

  const validation = parseLeadSubmission(rawBody);
  if (!validation.success) {
    return jsonResponse(
      {
        ok: false,
        error: 'Lead submission validation failed.',
        issues: validation.issues,
      },
      400
    );
  }

  if (validation.data.honeypot && validation.data.honeypot.trim().length > 0) {
    return jsonResponse(
      { ok: false, error: 'Submission rejected by spam protection.' },
      400
    );
  }

  const turnstileSecret = context.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    const remoteIp = context.request.headers.get('CF-Connecting-IP');
    const verified = await verifyTurnstileToken(
      validation.data.turnstileToken,
      turnstileSecret,
      remoteIp
    );
    if (!verified) {
      return jsonResponse(
        { ok: false, error: 'Spam verification failed.' },
        403
      );
    }
  }

  const recipientEmail = context.env.HALDEN_LEAD_RECIPIENT_EMAIL;
  if (!recipientEmail) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Lead routing is not configured. Set HALDEN_LEAD_RECIPIENT_EMAIL in Cloudflare Pages environment variables.',
      },
      503
    );
  }

  const ccEmails = context.env.HALDEN_LEAD_CC_EMAILS
    ? context.env.HALDEN_LEAD_CC_EMAILS.split(',')
        .map((email) => email.trim())
        .filter(Boolean)
    : undefined;

  const dispatchPayload = buildLeadDispatchPayload(validation.data, {
    recipientEmail,
    ccEmails,
    subjectPrefix: context.env.HALDEN_LEAD_SUBJECT_PREFIX,
    webhookUrl: context.env.HALDEN_LEAD_WEBHOOK_URL,
  });

  const deliveredVia: string[] = [];

  if (dispatchPayload.webhookUrl) {
    try {
      const webhookRes = await fetch(dispatchPayload.webhookUrl, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(dispatchPayload),
        signal: AbortSignal.timeout(OUTBOUND_TIMEOUT_MS),
      });

      if (!webhookRes.ok) {
        return jsonResponse(
          { ok: false, error: 'Failed to forward lead to configured webhook.' },
          502
        );
      }
      deliveredVia.push('webhook');
    } catch {
      return jsonResponse(
        { ok: false, error: 'Webhook delivery failed due to a network error or timeout.' },
        502
      );
    }
  }

  const emailAdapter = context.emailAdapter ?? unconfiguredLeadEmailAdapter;
  const emailResult = await emailAdapter.sendLeadEmail(
    dispatchPayload,
    context.env
  );
  if (emailResult.status === 'sent') {
    deliveredVia.push('email');
  }

  return jsonResponse(
    {
      ok: true,
      deliveredVia: deliveredVia.length > 0 ? deliveredVia : ['validated'],
      emailStatus: emailResult.status,
      subject: dispatchPayload.subject,
    },
    200
  );
}
