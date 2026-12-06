const allowedOrigins = new Set([
  'https://deepcsc.vercel.app',
  'https://deepcsc.dpdns.org',
]);
const ownerEmails = new Set(['sandeepharmen@gmail.com', 'punjabcsco6@gmail.com']);
const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';

function configuredKey(legacyName: string, keySetName: string) {
  const legacy = Deno.env.get(legacyName) || '';
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get(keySetName) || '{}');
    return typeof keys.default === 'string' ? keys.default : '';
  } catch {
    return '';
  }
}

function headers(origin: string | null) {
  const allowed = origin && allowedOrigins.has(origin) ? origin : 'null';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
}

function json(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers(origin), 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function readBody(request: Request, maxBytes = 2048): Promise<string | null> {
  if (Number(request.headers.get('content-length') || 0) > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(result);
}

function apiHeaders(key: string) {
  return {
    apikey: key,
    ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
    'Content-Type': 'application/json',
  };
}

function safeText(value: unknown, maxLength: number) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

async function requestAllowed(serviceKey: string, userId: string) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(serviceKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(`wa-request-summary:${userId}`));
  const hash = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/consume_customer_auth_rate_limit`, {
    method: 'POST',
    headers: apiHeaders(serviceKey),
    body: JSON.stringify({ p_bucket_hash: hash, p_limit: 5, p_window_seconds: 3600 }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('rate_limit_unavailable');
  return await response.json() === true;
}

async function updateDispatch(serviceKey: string, applicationId: string, values: Record<string, unknown>) {
  return fetch(`${supabaseUrl}/rest/v1/website_customer_request_alert_dispatches?application_id=eq.${encodeURIComponent(applicationId)}`, {
    method: 'PATCH',
    headers: { ...apiHeaders(serviceKey), Prefer: 'return=minimal' },
    body: JSON.stringify(values),
    cache: 'no-store',
  });
}

async function claimDispatch(serviceKey: string, applicationId: string, userId: string) {
  const base = `${supabaseUrl}/rest/v1/website_customer_request_alert_dispatches`;
  const insert = await fetch(base, {
    method: 'POST',
    headers: { ...apiHeaders(serviceKey), Prefer: 'return=minimal' },
    body: JSON.stringify({ application_id: applicationId, user_id: userId, consent_version: 'limited-summary-v1', delivery_status: 'sending' }),
    cache: 'no-store',
  }).catch(() => null);
  if (insert?.ok) return 'claimed';
  if (insert?.status !== 409) throw new Error('consent_record_unavailable');

  const query = new URLSearchParams({ select: 'delivery_status', application_id: `eq.${applicationId}`, user_id: `eq.${userId}`, limit: '1' });
  const existingResponse = await fetch(`${base}?${query}`, { headers: apiHeaders(serviceKey), cache: 'no-store' });
  const rows = existingResponse.ok ? await existingResponse.json().catch(() => []) : null;
  if (!Array.isArray(rows) || rows.length !== 1) throw new Error('consent_record_unavailable');
  if (rows[0].delivery_status === 'sent') return 'already_sent';
  if (rows[0].delivery_status !== 'failed') return 'already_processing';

  const retry = await fetch(`${base}?application_id=eq.${encodeURIComponent(applicationId)}&user_id=eq.${encodeURIComponent(userId)}&delivery_status=eq.failed`, {
    method: 'PATCH',
    headers: { ...apiHeaders(serviceKey), Prefer: 'return=representation' },
    body: JSON.stringify({ delivery_status: 'sending', consent_version: 'limited-summary-v1', consented_at: new Date().toISOString(), sent_at: null }),
    cache: 'no-store',
  });
  const retryRows = retry.ok ? await retry.json().catch(() => []) : [];
  return Array.isArray(retryRows) && retryRows.length === 1 ? 'claimed' : 'already_processing';
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get('origin');
  if (request.method === 'OPTIONS') {
    if (!origin || !allowedOrigins.has(origin)) return new Response(null, { status: 403, headers: headers(origin) });
    return new Response(null, { status: 204, headers: headers(origin) });
  }
  if (request.method !== 'POST') return json(405, { sent: false, error: 'Method not allowed.' }, origin);
  if (!origin || !allowedOrigins.has(origin)) return json(403, { sent: false, error: 'Website origin is not allowed.' }, origin);
  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) return json(415, { sent: false, error: 'Request must use JSON.' }, origin);

  let payload: { requestId?: unknown; consent?: unknown };
  try {
    const raw = await readBody(request);
    if (raw === null) return json(413, { sent: false, error: 'Request body is too large.' }, origin);
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return json(400, { sent: false, error: 'Request must be a JSON object.' }, origin);
    payload = parsed as { requestId?: unknown; consent?: unknown };
  } catch {
    return json(400, { sent: false, error: 'Request body is invalid.' }, origin);
  }
  const applicationId = typeof payload.requestId === 'string' ? payload.requestId : '';
  if (payload.consent !== true || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(applicationId)) {
    return json(400, { sent: false, error: 'Explicit consent and a valid request reference are required.' }, origin);
  }

  const token = (request.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/i)?.[1] || '';
  if (!token || !supabaseUrl) return json(401, { sent: false, error: 'Sign in to continue.' }, origin);
  const publishableKey = configuredKey('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS');
  const serviceKey = configuredKey('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS');
  if (!publishableKey || !serviceKey) return json(503, { sent: false, reason: 'not_configured', error: 'The secure alert service is not configured.' }, origin);

  let authResponse: Response;
  try {
    authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    return json(503, { sent: false, error: 'Could not verify the signed-in account.' }, origin);
  }
  if (!authResponse.ok) return json(401, { sent: false, error: 'Sign in again to continue.' }, origin);
  const user = await authResponse.json().catch(() => null);
  const userId = String(user?.id || '');
  if (!userId || ownerEmails.has(String(user?.email || '').toLowerCase())) return json(403, { sent: false, error: 'This action is for signed-in customer requests.' }, origin);

  const alertToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN') || '';
  const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID') || '';
  const recipient = (Deno.env.get('WHATSAPP_ALERT_TO') || '').replace(/\D/g, '');
  const template = Deno.env.get('WHATSAPP_REQUEST_TEMPLATE') || '';
  const templateLanguage = Deno.env.get('WHATSAPP_REQUEST_TEMPLATE_LANGUAGE') || 'en_US';
  const graphVersion = Deno.env.get('WHATSAPP_GRAPH_VERSION') || 'v27.0';
  if (!alertToken || !phoneNumberId || !recipient || !template) return json(503, { sent: false, reason: 'not_configured', error: 'Consent-based WhatsApp follow-up is not connected yet.' }, origin);
  if (recipient !== '917986630948' || !/^[0-9]+$/.test(phoneNumberId) || !/^[a-z0-9_]{1,512}$/.test(template)
    || !/^[a-z]{2}(?:_[A-Z]{2})?$/.test(templateLanguage) || !/^v\d+\.\d+$/.test(graphVersion)) {
    return json(503, { sent: false, reason: 'invalid_configuration', error: 'WhatsApp follow-up settings need correction.' }, origin);
  }

  let allowed = false;
  try {
    allowed = await requestAllowed(serviceKey, userId);
  } catch {
    return json(503, { sent: false, error: 'WhatsApp alert protection is temporarily unavailable.' }, origin);
  }
  if (!allowed) return json(429, { sent: false, error: 'Too many WhatsApp follow-up alerts. Try again later.' }, origin);

  const serviceHeaders = apiHeaders(serviceKey);
  const applicationQuery = new URLSearchParams({ select: 'id,service,applicant_name,mobile', id: `eq.${applicationId}`, owner_id: `eq.${userId}`, limit: '1' });
  const applicationResponse = await fetch(`${supabaseUrl}/rest/v1/customer_applications?${applicationQuery}`, {
    headers: serviceHeaders,
    cache: 'no-store',
  }).catch(() => null);
  if (!applicationResponse?.ok) return json(503, { sent: false, error: 'Could not verify your saved request.' }, origin);
  const applications = await applicationResponse.json().catch(() => []);
  if (!Array.isArray(applications) || applications.length !== 1) return json(404, { sent: false, error: 'This saved request was not found in your account.' }, origin);
  const application = applications[0];
  const name = safeText(application.applicant_name, 120);
  const mobile = String(application.mobile || '').replace(/\D/g, '').slice(0, 10);
  const service = safeText(application.service, 180);
  if (!name || !/^[6-9][0-9]{9}$/.test(mobile) || !service) return json(400, { sent: false, error: 'The saved request does not have valid contact details.' }, origin);

  let claim: string;
  try {
    claim = await claimDispatch(serviceKey, applicationId, userId);
  } catch {
    return json(503, { sent: false, error: 'Could not safely record your WhatsApp consent.' }, origin);
  }
  if (claim === 'already_sent') return json(200, { sent: false, reason: 'already_sent' }, origin);
  if (claim === 'already_processing') return json(200, { sent: false, reason: 'already_processing' }, origin);

  let messageResponse: Response;
  try {
    messageResponse = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${alertToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'template',
        template: {
          name: template,
          language: { code: templateLanguage },
          components: [{
            type: 'body',
            parameters: [name, mobile, service].map((text) => ({ type: 'text', text })),
          }],
        },
      }),
    });
  } catch {
    messageResponse = new Response(null, { status: 503 });
  }

  if (!messageResponse.ok) {
    await updateDispatch(serviceKey, applicationId, { delivery_status: 'failed' }).catch(() => {});
    return json(502, { sent: false, error: 'WhatsApp could not confirm the alert. Your request and files remain on the website.' }, origin);
  }
  await updateDispatch(serviceKey, applicationId, { delivery_status: 'sent', sent_at: new Date().toISOString() }).catch(() => {});
  return json(200, { sent: true }, origin);
});
