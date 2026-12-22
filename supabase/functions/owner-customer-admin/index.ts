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

function headers(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && allowedOrigins.has(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  };
}
function reply(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers(origin), 'Content-Type': 'application/json; charset=utf-8' }
  });
}
async function serviceRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(supabaseUrl + path, {
    ...init,
    headers: {
      apikey: serviceKey,
      ...(serviceKey.startsWith('eyJ') ? { Authorization: 'Bearer ' + serviceKey } : {}),
      'Content-Type': 'application/json',
      ...(init.headers || {})
    },
    cache: 'no-store'
  });
  const data = await response.json().catch(() => null);
  return { response, data };
}
async function readBody(request: Request) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > 1024 || !(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    throw new Error('Send a small JSON customer deletion request.');
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > 1024) throw new Error('Request is too large.');
  const body = JSON.parse(text);
  if (!body || Array.isArray(body) || typeof body !== 'object'
      || Object.keys(body).some(key => !['action', 'userId'].includes(key))
      || body.action !== 'delete' || !/^[0-9a-f-]{36}$/i.test(String(body.userId || ''))) {
    throw new Error('Customer deletion request is invalid.');
  }
  return String(body.userId);
}
function tokenClaims(token: string) {
  try {
    const part = token.split('.')[1];
    if (!part) return {};
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    return JSON.parse(atob(base64));
  } catch { return {}; }
}
async function collectObjects(bucket: string, userId: string) {
  const files: string[] = [];
  const queue = [userId];
  let visited = 0;
  while (queue.length) {
    const prefix = queue.shift()!;
    let offset = 0;
    while (true) {
      if (++visited > 200) throw new Error('Too many private storage folders to safely delete automatically.');
      const { response, data } = await serviceRequest('/storage/v1/object/list/' + bucket, {
        method: 'POST',
        body: JSON.stringify({ prefix, limit: 100, offset, sortBy: { column: 'name', order: 'asc' } })
      });
      if (!response.ok || !Array.isArray(data)) throw new Error('Could not list all private files. The account was not deleted.');
      for (const item of data) {
        const name = String(item?.name || '');
        if (!name || name === '.' || name === '..' || name.includes('/') || name.includes('\\')) continue;
        const path = prefix + '/' + name;
        if (item?.id || item?.metadata) files.push(path);
        else queue.push(path);
        if (files.length > 5000 || queue.length > 200) throw new Error('This account has too many private files to delete automatically. Contact Punjab CSC.');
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
    if (!origin || !allowedOrigins.has(origin)) return new Response(null, { status: 403, headers: headers(origin) });
    return new Response(null, { status: 204, headers: headers(origin) });
  }
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405, origin);
  if (!origin || !allowedOrigins.has(origin)) return reply({ error: 'This website origin is not allowed.' }, 403, origin);
  if (!supabaseUrl || !serviceKey) return reply({ error: 'Owner customer management is not configured.' }, 503, origin);

  const bearer = request.headers.get('authorization') || '';
  const accessToken = bearer.startsWith('Bearer ') ? bearer.slice(7) : '';
  const publicKey = request.headers.get('apikey') || '';
  if (!accessToken || !publicKey) return reply({ error: 'Sign in with the owner account first.' }, 401, origin);

  let userId = '';
  try { userId = await readBody(request); }
  catch (error) { return reply({ error: error instanceof Error ? error.message : 'Invalid request.' }, 400, origin); }

  const userResponse = await fetch(supabaseUrl + '/auth/v1/user', {
    headers: { apikey: publicKey, Authorization: 'Bearer ' + accessToken },
    cache: 'no-store'
  });
  const userData = await userResponse.json().catch(() => ({}));
  const claims = tokenClaims(accessToken);
  if (!userResponse.ok || !userData?.id || claims.sub !== userData.id
      || String(userData.email || '').toLowerCase() !== 'sandeepharmen@gmail.com'
      || claims.aal !== 'aal2') {
    return reply({ error: 'Owner Google Authenticator verification is required.' }, 403, origin);
  }

  const ownerCheck = await fetch(supabaseUrl + '/rest/v1/rpc/verify_punjab_csc_owner_access', {
    method: 'POST',
    headers: { apikey: publicKey, Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
    body: '{}',
    cache: 'no-store'
  });
  const ownerCheckData = await ownerCheck.json().catch(() => false);
  if (!ownerCheck.ok || ownerCheckData !== true) return reply({ error: 'This account does not have owner access.' }, 403, origin);

  const handle = await serviceRequest('/rest/v1/customer_login_handles?select=user_id&user_id=eq.' + encodeURIComponent(userId) + '&limit=1');
  if (!handle.response.ok) return reply({ error: 'Customer account could not be checked.' }, 503, origin);
  if (!Array.isArray(handle.data) || !handle.data.some(item => item.user_id === userId)) {
    return reply({ error: 'This user is not a customer account.' }, 404, origin);
  }

  try {
    for (const bucket of buckets) {
      const paths = await collectObjects(bucket, userId);
      for (let start = 0; start < paths.length; start += 100) {
        const { response } = await serviceRequest('/storage/v1/object/' + bucket, {
          method: 'DELETE',
          body: JSON.stringify({ prefixes: paths.slice(start, start + 100) })
        });
        if (!response.ok) throw new Error('Could not remove all private files. The account was not deleted.');
      }
    }
  } catch (error) {
    return reply({ error: error instanceof Error ? error.message : 'Private files could not be deleted.' }, 503, origin);
  }

  const deleted = await serviceRequest('/auth/v1/admin/users/' + encodeURIComponent(userId), { method: 'DELETE' });
  if (!deleted.response.ok) return reply({ error: 'Private files were removed, but the account could not be deleted. Contact Punjab CSC before trying again.' }, 503, origin);
  return reply({ status: 'deleted' }, 200, origin);
});
