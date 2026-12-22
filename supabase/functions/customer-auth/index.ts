const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
function configuredKey(legacyName: string, keySetName: string) {
  const legacy = Deno.env.get(legacyName) || '';
  if (legacy) return legacy;
  try {
    const keySet = JSON.parse(Deno.env.get(keySetName) || '{}');
    return typeof keySet.default === 'string' ? keySet.default : '';
  } catch {
    return '';
  }
}

const serviceKey = configuredKey('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS');
const allowedOrigins = new Set([
  'https://deepcsc.dpdns.org',
  'https://deepcsc.vercel.app',
  'https://deepcsc-gh6ima15p-deepcsc.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
]);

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

async function readSmallJson(request: Request, maxBytes = 2048) {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > maxBytes) throw new Error('Request is too large.');
  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    throw new Error('Send a JSON request.');
  }
  if (!request.body) throw new Error('Request body is missing.');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxBytes) {
      await reader.cancel();
      throw new Error('Request is too large.');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json; charset=utf-8' }
  });
}

function normalizeUsername(value: unknown) {
  return String(value || '').trim().toLowerCase();
}

function passwordIsStrong(password: string) {
  return password.length >= 12 && password.length <= 128
    && /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /[0-9]/.test(password)
    && /[^A-Za-z0-9]/.test(password);
}

async function serviceRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(`${supabaseUrl}${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      // Legacy service-role keys are JWTs. New sb_secret_* keys belong only in
      // the apikey header and must not be sent as bearer access tokens.
      ...(serviceKey.startsWith('eyJ') ? { Authorization: `Bearer ${serviceKey}` } : {}),
      'Content-Type': 'application/json',
      ...(init.headers || {})
    },
    cache: 'no-store'
  });
  const data = await response.json().catch(() => null);
  return { response, data };
}

async function rateLimitKey(value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(serviceKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function consumeLimit(address: string, mode: string) {
  const hash = await rateLimitKey(`customer-auth:${mode}:${address}`);
  const limit = mode === 'register' ? 10 : mode === 'recover' ? 5 : 20;
  const windowSeconds = mode === 'register' || mode === 'recover' ? 3600 : 900;
  const { response, data } = await serviceRequest('/rest/v1/rpc/consume_customer_auth_rate_limit', {
    method: 'POST',
    body: JSON.stringify({ p_bucket_hash: hash, p_limit: limit, p_window_seconds: windowSeconds })
  });
  if (!response.ok || data !== true) {
    if (response.ok && data === false) return false;
    throw new Error('Rate-limit service is temporarily unavailable.');
  }
  return true;
}

async function loginLockoutRequest(rpcName: string, usernameHash: string) {
  let response: Response;
  let data: unknown;
  try {
    const result = await serviceRequest(`/rest/v1/rpc/${rpcName}`, {
      method: 'POST',
      body: JSON.stringify({ p_username_hash: usernameHash })
    });
    response = result.response;
    data = result.data;
  } catch {
    console.error('customer-auth lockout RPC transport failure', rpcName);
    throw new Error('Login lockout service is temporarily unavailable.');
  }
  if (!response.ok) {
    const errorCode = data && typeof data === 'object' && 'code' in data && typeof data.code === 'string'
      ? data.code.slice(0, 40)
      : 'unexpected_response';
    console.error('customer-auth lockout RPC failure', rpcName, response.status, errorCode);
    throw new Error('Login lockout service is temporarily unavailable.');
  }
  if (rpcName === 'customer_auth_login_is_locked' && typeof data !== 'boolean') {
    console.error('customer-auth lockout check returned an invalid response', response.status, Array.isArray(data) ? 'array' : data === null ? 'null' : typeof data);
    throw new Error('Login lockout service is temporarily unavailable.');
  }
  // The record and clear RPCs have already completed when PostgREST returns
  // 2xx. Their response body is not needed; only the pre-login lock check must
  // return a boolean to decide whether sign-in can proceed.
  return typeof data === 'boolean' ? data : false;
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin');
  if (request.method === 'OPTIONS') {
    if (!origin || !allowedOrigins.has(origin)) return new Response(null, { status: 403, headers: corsHeaders(origin) });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, origin);
  if (!origin || !allowedOrigins.has(origin)) return json({ error: 'This website origin is not allowed.' }, 403, origin);
  if (!supabaseUrl || !serviceKey) return json({ error: 'Customer sign-in is not configured yet.' }, 503, origin);

  const publicKey = request.headers.get('apikey') || '';
  const knownPublicKeys = new Set([
    Deno.env.get('SUPABASE_ANON_KEY') || '',
    Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || '',
    configuredKey('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS')
  ].filter(Boolean));
  const publishableKeysJson = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '';
  if (publishableKeysJson) {
    try {
      const keys = JSON.parse(publishableKeysJson);
      for (const value of Object.values(keys)) if (typeof value === 'string') knownPublicKeys.add(value);
    } catch {}
  }
  if (!publicKey || !knownPublicKeys.size || !knownPublicKeys.has(publicKey)) {
    return json({ error: 'This website could not be verified.' }, 401, origin);
  }

  let input: { mode?: unknown; username?: unknown; password?: unknown; email?: unknown };
  try {
    const parsed: unknown = await readSmallJson(request);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return json({ error: 'Invalid request.' }, 400, origin);
    }
    if (Object.keys(parsed).some((key) => !['mode', 'username', 'password', 'email'].includes(key))) {
      return json({ error: 'Invalid request.' }, 400, origin);
    }
    input = parsed as { mode?: unknown; username?: unknown; password?: unknown; email?: unknown };
  } catch {
    return json({ error: 'Invalid or oversized request. Send a small JSON body.' }, 400, origin);
  }
  const mode = input.mode === 'register' ? 'register' : input.mode === 'login' ? 'login' : input.mode === 'recover' ? 'recover' : '';
  const username = typeof input.username === 'string' ? normalizeUsername(input.username) : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const recoveryEmail = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (!mode || !/^[a-z0-9_]{3,24}$/.test(username)
    || (mode !== 'recover' && (password.length < 1 || password.length > 128))
    || (mode === 'recover' && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail) || recoveryEmail.length > 254))) {
    return json({ error: 'Enter valid account details.' }, 400, origin);
  }
  if (mode === 'register' && !passwordIsStrong(password)) {
    return json({ error: 'Use at least 12 characters with uppercase and lowercase letters, a number and a symbol.' }, 400, origin);
  }

  const loginLockoutHash = mode === 'login'
    ? await rateLimitKey(`customer-auth:login-lockout:${username}`)
    : '';
  if (mode === 'login') {
    try {
      if (await loginLockoutRequest('customer_auth_login_is_locked', loginLockoutHash)) {
        return json({ error: 'Too many failed sign-in attempts. Wait 15 minutes before trying again.' }, 429, origin);
      }
    } catch {
      return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
    }
  }

  const clientAddress = request.headers.get('cf-connecting-ip')
    || request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
  try {
    const [ipAllowed, usernameAllowed] = await Promise.all([
      clientAddress === 'unknown' ? Promise.resolve(true) : consumeLimit(clientAddress, mode),
      mode === 'login' ? Promise.resolve(true) : consumeLimit(`username:${username}`, mode)
    ]);
    if (!ipAllowed || !usernameAllowed) return json({ error: 'Too many attempts. Wait a while and try again.' }, 429, origin);
  } catch {
    return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
  }

  if (mode === 'recover') {
    // Keep the public response identical when the username/email pair does not
    // match. Only an Auth-confirmed email on this customer's account is used.
    try {
      const lookup = await serviceRequest(`/rest/v1/customer_login_handles?select=user_id&username=eq.${encodeURIComponent(username)}&limit=1`);
      const userId = Array.isArray(lookup.data) ? String(lookup.data[0]?.user_id || '') : '';
      if (lookup.response.ok && userId) {
        const [authUserResult, profileResult] = await Promise.all([
          serviceRequest(`/auth/v1/admin/users/${encodeURIComponent(userId)}`),
          serviceRequest(`/rest/v1/customer_profiles?select=user_id&user_id=eq.${encodeURIComponent(userId)}&limit=1`)
        ]);
        const authUser = authUserResult.data?.user || authUserResult.data;
        const verifiedEmail = String(authUser?.email || '').trim().toLowerCase();
        const hasProfile = Array.isArray(profileResult.data) && profileResult.data.length === 1;
        if (authUserResult.response.ok && profileResult.response.ok && hasProfile
          && authUser?.email_confirmed_at && verifiedEmail === recoveryEmail
          && !verifiedEmail.endsWith('@accounts.invalid')) {
          const redirectTo = `${origin}/?password-reset=1`;
          await fetch(`${supabaseUrl}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
            method: 'POST',
            headers: { apikey: publicKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: verifiedEmail }),
            cache: 'no-store'
          }).catch(() => null);
        }
      }
    } catch {
      // Avoid account enumeration through recovery responses.
    }
    return json({ status: 'reset_link_requested' }, 200, origin);
  }

  let authEmail = '';
  if (mode === 'register') {
    const lookup = await serviceRequest(`/rest/v1/customer_login_handles?select=user_id&username=eq.${encodeURIComponent(username)}&limit=1`);
    if (!lookup.response.ok) return json({ error: 'Could not check the username. Try again.' }, 503, origin);
    if (Array.isArray(lookup.data) && lookup.data.length) return json({ error: 'That username is already in use. Choose another.' }, 409, origin);

    authEmail = `customer-${crypto.randomUUID()}@accounts.invalid`;
    const created = await serviceRequest('/auth/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify({ email: authEmail, password, email_confirm: true, user_metadata: { username } })
    });
    if (!created.response.ok || !created.data?.id) {
      return json({ error: 'The account could not be created. Check the details and try again.' }, 400, origin);
    }
    const saved = await serviceRequest('/rest/v1/customer_login_handles', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ user_id: created.data.id, username, auth_email: authEmail })
    });
    if (!saved.response.ok) {
      await serviceRequest(`/auth/v1/admin/users/${encodeURIComponent(created.data.id)}`, { method: 'DELETE' }).catch(() => {});
      if (saved.response.status === 409 || saved.response.status === 23505) return json({ error: 'That username is already in use. Choose another.' }, 409, origin);
      return json({ error: 'The account could not be saved. Try again.' }, 503, origin);
    }
  } else {
    const lookup = await serviceRequest(`/rest/v1/customer_login_handles?select=user_id&username=eq.${encodeURIComponent(username)}&limit=1`);
    if (!lookup.response.ok) return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
    const userId = Array.isArray(lookup.data) ? String(lookup.data[0]?.user_id || '') : '';
    if (!userId) {
      try {
        const locked = await loginLockoutRequest('record_customer_auth_login_failure', loginLockoutHash);
        if (locked) return json({ error: 'Too many failed sign-in attempts. Wait 15 minutes before trying again.' }, 429, origin);
      } catch {
        return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
      }
      return json({ error: 'Username or password is incorrect.' }, 401, origin);
    }
    const authUserResult = await serviceRequest(`/auth/v1/admin/users/${encodeURIComponent(userId)}`);
    const authUser = authUserResult.data?.user || authUserResult.data;
    authEmail = authUserResult.response.ok ? String(authUser?.email || '').trim().toLowerCase() : '';
    if (authUserResult.response.status === 404) {
      try {
        const locked = await loginLockoutRequest('record_customer_auth_login_failure', loginLockoutHash);
        if (locked) return json({ error: 'Too many failed sign-in attempts. Wait 15 minutes before trying again.' }, 429, origin);
      } catch {
        return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
      }
      return json({ error: 'Username or password is incorrect.' }, 401, origin);
    }
    if (!authUserResult.response.ok || !authEmail) {
      return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
    }
  }

  const signedIn = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: publicKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: authEmail, password }),
    cache: 'no-store'
  });
  const session = await signedIn.json().catch(() => null);
  if (!signedIn.ok || !session?.access_token || !session?.refresh_token) {
    const authErrorCode = typeof session?.error_code === 'string'
      ? session.error_code
      : typeof session?.code === 'string' ? session.code : '';
    if (mode === 'login' && authErrorCode === 'invalid_credentials') {
      try {
        const locked = await loginLockoutRequest('record_customer_auth_login_failure', loginLockoutHash);
        if (locked) return json({ error: 'Too many failed sign-in attempts. Wait 15 minutes before trying again.' }, 429, origin);
      } catch {
        return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
      }
    }
    if (signedIn.status === 429) return json({ error: 'Too many attempts. Wait a while and try again.' }, 429, origin);
    if (mode === 'login' && authErrorCode === 'invalid_credentials') {
      return json({ error: 'Username or password is incorrect.' }, 401, origin);
    }
    return json({ error: 'Sign-in is temporarily unavailable. Try again shortly.' }, 503, origin);
  }

  if (mode === 'login') {
    const handle = await serviceRequest('/rest/v1/customer_login_handles?select=user_id&username=' + encodeURIComponent(username) + '&limit=1');
    const userId = Array.isArray(handle.data) ? String(handle.data[0]?.user_id || '') : '';
    if (!handle.response.ok || !userId) return json({ error: 'Account status could not be checked. Try again shortly.' }, 503, origin);
    const status = await serviceRequest('/rest/v1/customer_account_controls?select=is_active&user_id=eq.' + encodeURIComponent(userId) + '&limit=1');
    if (!status.response.ok) return json({ error: 'Account status could not be checked. Try again shortly.' }, 503, origin);
    const control = Array.isArray(status.data) ? status.data[0] : null;
    if (control && control.is_active === false) return json({ error: 'This account is temporarily inactive. Contact Punjab CSC for help.' }, 403, origin);
  }

  if (mode === 'login' || mode === 'register') {
    const usernameHash = mode === 'login'
      ? loginLockoutHash
      : await rateLimitKey(`customer-auth:login-lockout:${username}`);
    try {
      await loginLockoutRequest('clear_customer_auth_login_failures', usernameHash);
    } catch {
      return json({ error: 'Sign-in protection is temporarily unavailable. Try again shortly.' }, 503, origin);
    }
  }
  return json({ session, username }, 200, origin);
});
