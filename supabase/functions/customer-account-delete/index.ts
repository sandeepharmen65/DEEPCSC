import "@supabase/functions-js/edge-runtime.d.ts";

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
function configuredKey(legacyName: string, keySetName: string) {
  const legacy = Deno.env.get(legacyName) || '';
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get(keySetName) || '{}');
    return typeof keys.default === 'string' ? keys.default : '';
  } catch { return ''; }
}

const serviceKey = configuredKey('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS');
const allowedOrigins = new Set([
  'https://deepcsc.dpdns.org',
  'https://deepcsc.vercel.app',
  'https://deepcsc-gh6ima15p-deepcsc.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
]);
const buckets = ['deep-csc-private-documents', 'deep-csc-profile-photos'];

function corsHeaders(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && allowedOrigins.has(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  };
}

function reply(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json; charset=utf-8' }
  });
}

async function readBody(request: Request) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > 2048 || !(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) throw new Error('Send a small JSON confirmation.');
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > 2048) throw new Error('Request is too large.');
  const body = JSON.parse(text);
  if (!body || Array.isArray(body) || typeof body !== 'object' || Object.keys(body).some(key => !['confirmUsername', 'currentPassword'].includes(key))) throw new Error('Invalid confirmation.');
  const confirmUsername = String(body.confirmUsername || '').trim().toLowerCase();
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  if (!/^[a-z0-9_]{3,24}$/.test(confirmUsername)) throw new Error('Type your username to confirm deletion.');
  if (!currentPassword || currentPassword.length > 128) throw new Error('Enter your current password to confirm deletion.');
  return { confirmUsername, currentPassword };
}

async function consumeReauthenticationLimit(userId: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(serviceKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`customer-account-delete:${userId}`));
  const bucketHash = Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
  const { response, data } = await serviceRequest('/rest/v1/rpc/consume_customer_auth_rate_limit', {
    method: 'POST',
    body: JSON.stringify({ p_bucket_hash: bucketHash, p_limit: 5, p_window_seconds: 900 })
  });
  if (!response.ok || typeof data !== 'boolean') return null;
  return data;
}

async function serviceRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(`${supabaseUrl}${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      ...(serviceKey.startsWith('eyJ') ? { Authorization: `Bearer ${serviceKey}` } : {}),
      'Content-Type': 'application/json',
      ...(init.headers || {})
    },
    cache: 'no-store'
  });
  const data = await response.json().catch(() => null);
  return { response, data };
}

async function collectCustomerObjects(storageBucket: string, userId: string) {
  const files: string[] = [];
  const queue = [userId];
  let visited = 0;
  while (queue.length) {
    const prefix = queue.shift()!;
    let offset = 0;
    while (true) {
      visited += 1;
      if (visited > 200) throw new Error('Too many private storage folders to safely remove automatically.');
      const { response, data } = await serviceRequest(`/storage/v1/object/list/${storageBucket}`, {
        method: 'POST',
        body: JSON.stringify({ prefix, limit: 100, offset, sortBy: { column: 'name', order: 'asc' } })
      });
      if (!response.ok || !Array.isArray(data)) throw new Error('Could not list all private customer files. Nothing else was deleted.');
      for (const entry of data) {
        const name = String(entry?.name || '');
        if (!name || name === '.' || name === '..' || name.includes('/') || name.includes('\\')) continue;
        const fullPath = `${prefix}/${name}`;
        if (entry?.id || entry?.metadata) files.push(fullPath);
        else queue.push(fullPath);
        if (files.length > 5000 || queue.length > 200) throw new Error('This account has too many private files to remove automatically. Contact Punjab CSC for help.');
      }
      if (data.length < 100) break;
      offset += data.length;
    }
  }
  return files;
}

Deno.serve(async request => {
  const origin = request.headers.get('origin');
  if (request.method === 'OPTIONS') {
    if (!origin || !allowedOrigins.has(origin)) return new Response(null, { status: 403, headers: corsHeaders(origin) });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405, origin);
  if (!origin || !allowedOrigins.has(origin)) return reply({ error: 'This website origin is not allowed.' }, 403, origin);
  if (!supabaseUrl || !serviceKey) return reply({ error: 'Account deletion is not configured.' }, 503, origin);

  const authorization = request.headers.get('authorization') || '';
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const publicKey = request.headers.get('apikey') || '';
  if (!accessToken || !publicKey) return reply({ error: 'Sign in again before deleting your account.' }, 401, origin);

  let confirmation: { confirmUsername: string; currentPassword: string };
  try { confirmation = await readBody(request); }
  catch (error) { return reply({ error: error instanceof Error ? error.message : 'Invalid confirmation.' }, 400, origin); }
  const { confirmUsername: username, currentPassword } = confirmation;

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: publicKey, Authorization: `Bearer ${accessToken}` }, cache: 'no-store'
  });
  const userData = await userResponse.json().catch(() => ({}));
  const userId = String(userData?.id || '');
  if (!userResponse.ok || !/^[0-9a-f-]{36}$/i.test(userId)) return reply({ error: 'Your sign-in has expired. Sign in again.' }, 401, origin);

  const handle = await serviceRequest(`/rest/v1/customer_login_handles?select=user_id,username&user_id=eq.${encodeURIComponent(userId)}&limit=1`);
  const row = Array.isArray(handle.data) ? handle.data[0] : null;
  if (!handle.response.ok || !row || row.user_id !== userId) return reply({ error: 'Only a customer account can be deleted here.' }, 403, origin);
  if (String(row.username).toLowerCase() !== username) return reply({ error: 'The username did not match. Nothing was deleted.' }, 400, origin);

  let allowed: boolean | null;
  try { allowed = await consumeReauthenticationLimit(userId); }
  catch { allowed = null; }
  if (allowed === false) return reply({ error: 'Too many password checks. Wait 15 minutes before trying again.' }, 429, origin);
  if (allowed !== true) return reply({ error: 'Account security is temporarily unavailable. Nothing was deleted.' }, 503, origin);

  const authEmail = String(userData?.email || '').trim();
  if (!authEmail || authEmail.length > 254) return reply({ error: 'Your account could not be verified. Nothing was deleted.' }, 401, origin);
  const reauthenticated = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: publicKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: authEmail, password: currentPassword }),
    cache: 'no-store'
  });
  const reauthenticatedUser = await reauthenticated.json().catch(() => null);
  if (!reauthenticated.ok || String(reauthenticatedUser?.user?.id || '') !== userId) {
    return reply({ error: 'The current password could not be verified. Nothing was deleted.' }, 401, origin);
  }

  try {
    for (const storageBucket of buckets) {
      const paths = await collectCustomerObjects(storageBucket, userId);
      for (let start = 0; start < paths.length; start += 100) {
        const { response } = await serviceRequest(`/storage/v1/object/${storageBucket}`, {
          method: 'DELETE',
          body: JSON.stringify({ prefixes: paths.slice(start, start + 100) })
        });
        if (!response.ok) throw new Error('Could not remove all private customer files. The account was not deleted. Contact Punjab CSC for help.');
      }
    }
  } catch (error) {
    return reply({ error: error instanceof Error ? error.message : 'Private files could not be removed.' }, 503, origin);
  }

  const deleted = await serviceRequest(`/auth/v1/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
  if (!deleted.response.ok) return reply({ error: 'Private files were removed, but the account could not be deleted. Contact Punjab CSC before trying again.' }, 503, origin);
  return reply({ status: 'deleted' }, 200, origin);
});
