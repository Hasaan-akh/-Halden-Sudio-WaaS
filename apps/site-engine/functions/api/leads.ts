import {
  buildLeadDispatchPayload,
  parseLeadSubmission,
} from '../../src/lib/lead-capture';

export interface PagesFunctionContext {
  request: Request;
  env: Record<string, string | undefined>;
}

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

  const verification = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    }
  );

  if (!verification.ok) {
    return false;
  }

  const result = (await verification.json()) as { success?: boolean };
  return result.success === true;
}

export async function onRequestPost(
  context: PagesFunctionContext
): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await context.request.json();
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

  if (dispatchPayload.webhookUrl) {
    const webhookRes = await fetch(dispatchPayload.webhookUrl, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(dispatchPayload),
    });

    if (!webhookRes.ok) {
      return jsonResponse(
        { ok: false, error: 'Failed to forward lead to configured webhook.' },
        502
      );
    }
  }

  // Transactional email provider integration remains [OPEN] per PD-04;
  // webhook delivery is active when HALDEN_LEAD_WEBHOOK_URL is configured.
  return jsonResponse(
    {
      ok: true,
      deliveredVia: dispatchPayload.webhookUrl ? ['webhook'] : ['validated'],
      subject: dispatchPayload.subject,
    },
    200
  );
}
