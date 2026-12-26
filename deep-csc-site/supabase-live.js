(() => {
  const url = window.DEEP_CSC_SUPABASE_URL || '';
  const key = window.DEEP_CSC_SUPABASE_PUBLISHABLE_KEY || '';
  const bucket = 'deep-csc-private-documents';
  const profilePhotoBucket = 'deep-csc-profile-photos';
  const ownerCertificateBucket = 'deep-csc-owner-certificates';
  const OWNER_EMAILS = new Set(['sandeepharmen@gmail.com']);
  const isOwnerEmail = email => OWNER_EMAILS.has(String(email || '').trim().toLowerCase());
  const authRedirectTo = query => {
    const allowedOrigins = new Set([
      'https://deepcsc.dpdns.org',
      'https://deepcsc.vercel.app',
      'https://deepcsc-gh6ima15p-deepcsc.vercel.app',
      'http://localhost:5173',
      'http://127.0.0.1:5173'
    ]);
    const origin = allowedOrigins.has(window.location.origin) ? window.location.origin : 'https://deepcsc.dpdns.org';
    return origin + '/?' + query;
  };
  const strongPassword = password => password.length >= 12 && password.length <= 128
    && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password);
  let session = null;
  let account = null;

  function requireConfig() {
    if (!url || !key) throw new Error('Punjab CSC account service is not configured.');
  }

  function setSession(value, username = '') {
    session = value;
    if (!session.expires_at) session.expires_at = Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600);
    const meta = session.user && session.user.user_metadata || {};
    const phoneDigits = String(session.user && session.user.phone || '').replace(/\D/g, '');
    const authMobile = phoneDigits.length === 12 && phoneDigits.startsWith('91') ? phoneDigits.slice(2) : phoneDigits;
    const email = String(session.user && session.user.email || '').trim().toLowerCase();
    const isOwner = isOwnerEmail(email);
    account = session.user ? {
      id: session.user.id,
      username: username || meta.username || '',
      name: meta.full_name || '',
      mobile: /^[6-9][0-9]{9}$/.test(authMobile) ? authMobile : (meta.mobile || ''),
      // Customer login stays username-based. Show only an Auth email that has
      // been confirmed and is not the private synthetic username-login alias.
      email: isOwner ? email : (session.user.email_confirmed_at && !email.endsWith('@accounts.invalid') ? email : ''),
      recoveryEmailVerified: Boolean(isOwner || (session.user.email_confirmed_at && !email.endsWith('@accounts.invalid'))),
      phoneVerified: Boolean(session.user.phone)
    } : null;
  }

  async function getToken() {
    requireConfig();
    if (!session || !session.access_token) throw new Error('Sign in first to save and track your application.');
    if (Number(session.expires_at || 0) * 1000 > Date.now() + 60000) return session.access_token;
    if (!session.refresh_token) {
      session = null;
      account = null;
      throw new Error('Your secure session expired. Please sign in again.');
    }
    const response = await fetch(url + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) {
      session = null;
      account = null;
      throw new Error('Your secure session expired. Please sign in again.');
    }
    setSession(data, account && account.username || '');
    return session.access_token;
  }

  async function request(path, options = {}) {
    requireConfig();
    const method = options.method || 'GET';
    const headers = { apikey: key, ...(options.headers || {}) };
    if (options.auth !== false) headers.Authorization = 'Bearer ' + await getToken();
    let body = options.body;
    if (body instanceof Blob) {
      if (options.contentType) headers['Content-Type'] = options.contentType;
    } else if (body !== undefined && body !== null) {
      headers['Content-Type'] = 'application/json';
      if (typeof body !== 'string') body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch(url + path, { method, headers, body, cache: 'no-store' });
    } catch {
      throw new Error('Punjab CSC secure account service could not be reached.');
    }
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('json')
      ? await response.json().catch(() => ({}))
      : await response.text().catch(() => '');
    if (!response.ok) {
      throw new Error((data && typeof data === 'object' && (data.msg || data.message || data.error_description || data.error)) || 'Secure request failed (' + response.status + ').');
    }
    return data;
  }

  async function getCustomerProfile() {
    if (!account || !session) throw new Error('Sign in first to continue.');
    if (isOwnerEmail(account.email)) return null;
    const rows = await request('/rest/v1/customer_profiles?select=user_id,full_name,mobile,created_at,updated_at,profile_photo_path,date_of_birth,hobby,village,district,tehsil,state,gps_latitude,gps_longitude,gps_location_consented,family_members&user_id=eq.' + encodeURIComponent(account.id) + '&limit=1');
    const profile = Array.isArray(rows) ? rows[0] || null : null;
    if (profile) {
      account.name = profile.full_name;
      account.mobile = profile.mobile;
    }
    return profile;
  }

  async function saveCustomerProfile(input) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with a customer account to edit this profile.');
    const fullName = String(input.fullName || '').trim();
    const mobile = String(input.mobile || '').replace(/\D/g, '');
    const profilePhotoPath = String(input.profilePhotoPath || '').trim() || null;
    const dateOfBirth = String(input.dateOfBirth || '').trim() || null;
    const hobby = String(input.hobby || '').trim() || null;
    const village = String(input.village || '').trim() || null;
    const district = String(input.district || '').trim() || null;
    const tehsil = String(input.tehsil || '').trim() || null;
    const state = String(input.state || '').trim() || null;
    const gpsLatitude = input.gpsLatitude === '' || input.gpsLatitude == null ? null : Number(input.gpsLatitude);
    const gpsLongitude = input.gpsLongitude === '' || input.gpsLongitude == null ? null : Number(input.gpsLongitude);
    const gpsLocationConsented = Boolean(input.gpsLocationConsented);
    const familyMembers = Array.isArray(input.familyMembers) ? input.familyMembers : [];
    if (fullName.length < 2 || fullName.length > 120) throw new Error('Enter your full name (2–120 characters).');
    if (!/^[6-9][0-9]{9}$/.test(mobile)) throw new Error('Enter a valid 10-digit WhatsApp number.');
    if (dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number(dateOfBirth.slice(0, 4)) < 1900 || Number.isNaN(Date.parse(dateOfBirth)) || new Date(dateOfBirth + 'T00:00:00.000Z').toISOString().slice(0, 10) !== dateOfBirth || new Date(dateOfBirth + 'T00:00:00.000Z').getTime() > Date.now())) throw new Error('Enter a valid date of birth that is not in the future.');
    if ((hobby && hobby.length > 160) || (village && village.length > 100) || (district && district.length > 100) || (tehsil && tehsil.length > 100) || (state && state.length > 80)) throw new Error('One of your profile details is too long.');
    if ((gpsLatitude === null) !== (gpsLongitude === null) || (gpsLatitude !== null && (!Number.isFinite(gpsLatitude) || !Number.isFinite(gpsLongitude) || gpsLatitude < -90 || gpsLatitude > 90 || gpsLongitude < -180 || gpsLongitude > 180)) || (gpsLatitude !== null && !gpsLocationConsented)) throw new Error('Allow GPS sharing and provide a valid location, or clear both coordinates.');
    if (profilePhotoPath && !new RegExp('^' + account.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/profile/[0-9a-f-]{36}\\.(jpg|png|webp)$', 'i').test(profilePhotoPath)) throw new Error('Profile photo path is invalid. Upload the photo again.');
    if (familyMembers.length > 20 || familyMembers.some(member => !member || !['mother', 'father', 'sister', 'brother'].includes(member.relationship) || typeof member.full_name !== 'string' || member.full_name.trim().length < 2 || member.full_name.trim().length > 100)) throw new Error('Check the family member names and try again.');
    const profileData = {
      full_name: fullName, mobile,
      profile_photo_path: profilePhotoPath, date_of_birth: dateOfBirth, hobby,
      village, district, tehsil, state,
      gps_latitude: gpsLatitude, gps_longitude: gpsLongitude,
      gps_location_consented: gpsLocationConsented,
      family_members: familyMembers.map(member => ({ relationship: member.relationship, full_name: member.full_name.trim() }))
    };
    const existing = await getCustomerProfile();
    if (existing) {
      const same = existing.full_name === fullName && existing.mobile === mobile
        && (existing.profile_photo_path || null) === profilePhotoPath
        && (existing.date_of_birth || null) === dateOfBirth && (existing.hobby || null) === hobby
        && (existing.village || null) === village && (existing.district || null) === district
        && (existing.tehsil || null) === tehsil && (existing.state || null) === state
        && (existing.gps_latitude == null ? null : Number(existing.gps_latitude)) === gpsLatitude
        && (existing.gps_longitude == null ? null : Number(existing.gps_longitude)) === gpsLongitude
        && Boolean(existing.gps_location_consented) === gpsLocationConsented
        && JSON.stringify(existing.family_members || []) === JSON.stringify(profileData.family_members);
      if (same) return existing;
      return submitCustomerChangeRequest('profile', account.id, 'update', profileData);
    }
    await request('/rest/v1/customer_profiles', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      // updated_at is set by the database trigger; customers intentionally do
      // not receive direct write permission for that audit column.
      body: { user_id: account.id, ...profileData }
    });
    account.name = fullName;
    account.mobile = mobile;
    if (!existing) notifyOwnerOfNewCustomer().catch(() => {});
    return { user_id: account.id, ...profileData };
  }

  async function uploadCustomerProfilePhoto(file) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with a customer account to add a profile photo.');
    if (!(file instanceof Blob) || file.size < 1 || file.size > 2 * 1024 * 1024) throw new Error('Choose a profile photo up to 2 MB.');
    const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    const extension = extensions[file.type];
    if (!extension) throw new Error('Choose a JPG, PNG or WebP photo.');
    const path = account.id + '/profile/' + crypto.randomUUID() + '.' + extension;
    await request('/storage/v1/object/' + profilePhotoBucket + '/' + path.split('/').map(encodeURIComponent).join('/'), {
      method: 'POST', body: file, contentType: file.type,
      headers: { 'x-upsert': 'false', 'cache-control': '3600' }
    });
    return path;
  }

  async function downloadCustomerProfilePhoto(objectPath) {
    if (!account || !session) throw new Error('Sign in to view your profile photo.');
    const path = String(objectPath || '');
    const segments = path.split('/');
    if (segments.length !== 3 || segments[0] !== account.id || segments[1] !== 'profile' || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(segments[2])) throw new Error('This profile photo is not available in your account.');
    const response = await fetch(url + '/storage/v1/object/authenticated/' + profilePhotoBucket + '/' + segments.map(encodeURIComponent).join('/'), {
      headers: { apikey: key, Authorization: 'Bearer ' + await getToken() }, cache: 'no-store'
    });
    if (!response.ok) throw new Error('Private profile photo could not be opened (' + response.status + ').');
    return response.blob();
  }

  async function deleteOwnCustomerAccount(confirmUsername, currentPassword) {
    requireCustomerChangeActor();
    const username = String(confirmUsername || '').trim().toLowerCase();
    if (username !== String(account.username || '').toLowerCase()) throw new Error('Type your username exactly to confirm account deletion.');
    if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length > 128) throw new Error('Enter your current password to confirm account deletion.');
    return request('/functions/v1/customer-account-delete', {
      method: 'POST', body: { confirmUsername: username, currentPassword }
    });
  }

  function requireCustomerChangeActor() {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account to request this change.');
  }

  async function submitCustomerChangeRequest(targetType, targetId, action, payload = {}) {
    requireCustomerChangeActor();
    if (!['profile', 'application', 'document'].includes(targetType)) throw new Error('Change request type is not valid.');
    if (!['update', 'archive', 'restore', 'delete'].includes(action)) throw new Error('Change request action is not valid.');
    const id = String(targetId || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Change request reference is not valid.');
    const created = await request('/rest/v1/customer_change_requests', {
      method: 'POST', headers: { Prefer: 'return=representation' },
      body: { customer_id: account.id, target_type: targetType, target_id: id, action, payload }
    });
    const row = Array.isArray(created) ? created[0] : created;
    if (!row?.id) throw new Error('Your change could not be submitted for owner approval.');
    return row;
  }

  async function listMyCustomerChangeRequests() {
    requireCustomerChangeActor();
    return request('/rest/v1/customer_change_requests?select=id,target_type,target_id,action,payload,status,requested_at,reviewed_at,review_note&customer_id=eq.' + encodeURIComponent(account.id) + '&order=requested_at.desc&limit=100');
  }

  async function listOwnerCustomerChanges() {
    requireOwnerAal2();
    return request('/rest/v1/customer_change_requests?select=id,customer_id,target_type,target_id,action,payload,status,requested_at&status=eq.pending&order=requested_at.asc&limit=100');
  }

  async function removeFilesForCustomerChange(requestId) {
    requireOwnerAal2();
    const id = validateCustomerApplicationId(requestId);
    const rows = await request('/rest/v1/customer_change_requests?select=id,customer_id,target_type,target_id,action,status&id=eq.' + encodeURIComponent(id) + '&status=eq.pending&limit=1');
    const change = Array.isArray(rows) ? rows[0] : null;
    if (!change || change.action !== 'delete' || !['application', 'document'].includes(change.target_type)) throw new Error('This is not a pending document deletion request. Refresh the owner queue.');
    const column = change.target_type === 'application' ? 'application_id' : 'id';
    const docs = await request('/rest/v1/customer_documents?select=object_path&' + column + '=eq.' + encodeURIComponent(change.target_id) + '&owner_id=eq.' + encodeURIComponent(change.customer_id));
    const paths = (docs || []).map(row => row.object_path).filter(path => typeof path === 'string' && path.startsWith(change.customer_id + '/'));
    if (paths.length) await request('/storage/v1/object/' + bucket, { method: 'DELETE', body: { prefixes: paths } });
    return paths.length;
  }

  async function reviewCustomerChangeRequest(requestId, approve, reason = '') {
    requireOwnerAal2();
    const id = validateCustomerApplicationId(requestId);
    return request('/rest/v1/rpc/review_customer_change_request', {
      method: 'POST',
      body: { p_request_id: id, p_approve: Boolean(approve), p_reason: String(reason || '').slice(0, 500) }
    });
  }

  async function auth(mode, payload) {
    requireConfig();
    const isOwner = mode === 'owner-login';
    const isSignup = mode === 'register';
    if (!isOwner) {
      const username = String(payload.username || '').trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(username)) throw new Error('Username must be 3–24 characters using English letters, numbers or underscore.');
      if (!payload.password) throw new Error('Enter your password.');
      if (isSignup && (String(payload.password).length < 12 || !/[A-Z]/.test(payload.password) || !/[a-z]/.test(payload.password) || !/[0-9]/.test(payload.password) || !/[^A-Za-z0-9]/.test(payload.password))) {
        throw new Error('Use at least 12 characters with uppercase and lowercase letters, a number and a symbol.');
      }
      const response = await fetch(url + '/functions/v1/customer-auth', {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: isSignup ? 'register' : 'login', username, password: payload.password }),
        cache: 'no-store'
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.session || !result.session.access_token) {
        throw new Error(result.error || (response.status === 429 ? 'Too many attempts. Wait a few minutes and try again.' : 'Username or password is incorrect.'));
      }
      setSession(result.session, result.username || username);
      return { status: 'signed_in', created: isSignup, account };
    }
    const email = String(payload.email || '').trim().toLowerCase();
    if (isSignup || !isOwnerEmail(email) || !payload.password) throw new Error('Enter the verified Punjab CSC owner email and password.');
    const endpoint = '/auth/v1/token?grant_type=password';
    const body = { email, password: payload.password };
    const response = await fetch(url + endpoint, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.msg || data.message || data.error_description || data.error;
      if (data.code === 'invalid_credentials' || String(message).toLowerCase().includes('invalid login credentials')) throw new Error('The owner email or password does not match.');
      throw new Error(message || 'Owner sign-in failed. Check the email and password.');
    }
    if (!data.access_token) throw new Error('Owner sign-in did not return a secure session.');
    setSession(data);
    return { status: 'signed_in', account };
  }

  async function requestRecoveryEmailVerification(email, currentPassword) {
    requireConfig();
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in to a customer account before changing its recovery email.');
    const address = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) throw new Error('Enter a valid recovery email address.');
    if (!String(currentPassword || '')) throw new Error('Enter your current password to verify this change.');
    const currentAuthEmail = String(session.user && session.user.email || '').trim().toLowerCase();
    if (!currentAuthEmail) throw new Error('Could not verify this account. Sign in again and retry.');
    if (address === String(account.email || '').toLowerCase() && account.recoveryEmailVerified) return { status: 'already_verified' };
    const username = account.username;
    await auth('login', { username, password: currentPassword });
    const redirectTo = authRedirectTo('email-verified=1');
    const updatedUser = await request('/auth/v1/user?redirect_to=' + encodeURIComponent(redirectTo), {
      method: 'PUT',
      body: { email: address }
    });
    setSession({ ...session, user: updatedUser || session.user }, username);
    return { status: 'verification_links_requested' };
  }

  async function requestPasswordRecovery(username, email) {
    requireConfig();
    const address = String(email || '').trim().toLowerCase();
    const normalizedUsername = String(username || '').trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(normalizedUsername)) throw new Error('Enter the username on your customer account.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) throw new Error('Enter your verified recovery email address.');
    const response = await fetch(url + '/functions/v1/customer-auth', {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'recover', username: normalizedUsername, email: address }),
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.msg || data.message || data.error_description || data.error;
      if (response.status === 429) throw new Error('Too many reset requests. Wait a while and try again.');
      throw new Error(message || 'Could not start password recovery. Try again shortly.');
    }
    return { status: 'reset_link_requested' };
  }

  async function changeCustomerPassword(currentPassword, password) {
    requireConfig();
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in to a customer account before changing its password.');
    const nextPassword = String(password || '');
    if (!String(currentPassword || '')) throw new Error('Enter your current password.');
    if (!strongPassword(nextPassword)) throw new Error('Use 12+ characters with uppercase and lowercase letters, a number and a symbol.');
    const username = account.username;
    await auth('login', { username, password: currentPassword });
    const updatedUser = await request('/auth/v1/user', {
      method: 'PUT',
      body: { password: nextPassword, current_password: currentPassword }
    });
    setSession({ ...session, user: updatedUser || session.user }, username);
    return { status: 'password_updated' };
  }

  async function updatePassword(password) {
    requireConfig();
    const nextPassword = String(password || '');
    if (!session || !session.access_token) throw new Error('Open the password reset link from your email before choosing a new password.');
    if (!strongPassword(nextPassword)) throw new Error('Use 12+ characters with uppercase and lowercase letters, a number and a symbol.');
    const response = await fetch(url + '/auth/v1/user', {
      method: 'PUT',
      headers: { apikey: key, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: nextPassword }),
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.msg || data.message || data.error_description || data.error;
      throw new Error(message || 'Could not update the password. Request a new reset link and try again.');
    }
    setSession({ ...session, user: data || session.user }, account && account.username || '');
    return { status: 'password_updated' };
  }

  async function initialize() {
    requireConfig();
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const passwordRecovery = params.get('type') === 'recovery' || queryParams.get('password-reset') === '1';
    const emailVerified = params.get('type') === 'email_change' || queryParams.get('email-verified') === '1';
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    if (!accessToken || !refreshToken) return { passwordRecovery: false, emailVerified: false, recoveryLinkInvalid: passwordRecovery };
    const response = await fetch(url + '/auth/v1/user', {
      headers: { apikey: key, Authorization: 'Bearer ' + accessToken },
      cache: 'no-store'
    });
    const user = await response.json().catch(() => null);
    if (!response.ok || !user || !user.id) return { passwordRecovery: false, emailVerified: false, recoveryLinkInvalid: passwordRecovery };
    setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: Number(params.get('expires_in') || 3600),
      user
    });
    history.replaceState(null, '', window.location.pathname);
    if (!passwordRecovery) await getCustomerProfile();
    return { passwordRecovery, emailVerified };
  }

  async function createApplication(input) {
    const profile = await getCustomerProfile();
    if (!profile) throw new Error('Create your customer profile before submitting an application.');
    const applicantName = String(input.name || '').trim();
    const mobile = String(input.mobile || '').replace(/\D/g, '');
    const service = String(input.service || '').trim();
    const email = String(input.email || '').trim();
    const notes = String(input.notes || '').trim();
    const location = input.location || null;
    if (!applicantName || applicantName.length > 100) throw new Error('Enter a name up to 100 characters.');
    if (!/^[6-9][0-9]{9}$/.test(mobile)) throw new Error('Enter a valid 10-digit Indian mobile number.');
    if (!service || service.length > 160) throw new Error('Choose a service up to 160 characters.');
    if (email.length > 254) throw new Error('Email address is too long.');
    if (notes.length > 8000) throw new Error('Request details must be 8,000 characters or fewer.');
    if (location) {
      const latitude = Number(location.latitude);
      const longitude = Number(location.longitude);
      const accuracy = Number(location.accuracy);
      if (!['Home visit request', 'Shop appointment request'].includes(service) || location.consented !== true) throw new Error('A location is only accepted for a consented shop or home appointment.');
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
        || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
        || !Number.isFinite(accuracy) || accuracy <= 0 || accuracy > 20000) {
        throw new Error('The GPS location was not valid. You can still send the address without GPS.');
      }
    }
    const created = await request('/rest/v1/customer_applications', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: {
        owner_id: account.id,
        service,
        applicant_name: applicantName,
        mobile,
        contact_email: input.useAccountEmail === false ? email : (email || account.email || ''),
        notes,
        ...(location ? {
          location_latitude: Number(location.latitude),
          location_longitude: Number(location.longitude),
          location_accuracy_m: Number(location.accuracy),
          location_sharing_consented: true
        } : {})
      }
    });
    const application = Array.isArray(created) ? created[0] : created;
    if (!application || !application.id) throw new Error('Request could not be saved to your account.');
    let stored = 0;
    let storageError = '';
    if (input.storeFiles) {
      for (const file of input.files || []) {
        let objectPath = '';
        try {
          if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type) || file.size < 1 || file.size > 10485760) {
            throw new Error('A file did not meet the JPG, PNG, PDF or 10 MB limit.');
          }
          const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'pdf';
          objectPath = account.id + '/' + application.id + '/' + crypto.randomUUID() + '.' + extension;
          const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
          await request('/storage/v1/object/' + bucket + '/' + encodedPath, {
            method: 'POST',
            body: file,
            contentType: file.type,
            headers: { 'x-upsert': 'false', 'cache-control': '3600' }
          });
          await request('/rest/v1/customer_documents', {
            method: 'POST',
            body: {
              application_id: application.id,
              owner_id: account.id,
              object_path: objectPath,
              original_name: file.name.slice(0, 180),
              media_type: file.type,
              file_size_bytes: file.size
            }
          });
          stored += 1;
        } catch (error) {
          if (objectPath) await request('/storage/v1/object/' + bucket, {
            method: 'DELETE',
            body: { prefixes: [objectPath] }
          }).catch(() => {});
          storageError = error.message;
          break;
        }
      }
    }
    if (input.storeFiles && storageError) {
      throw new Error('Your request is saved in your account, but a private file could not be uploaded. Review the saved request and contact Punjab CSC if the file is still missing.');
    }
    return { id: application.id.slice(0, 8).toUpperCase(), applicationNumber: application.application_number || ('PSC-' + application.id.replace(/-/g, '').toUpperCase()), requestId: application.id, stored, storageError };
  }

  async function createOwnerApplication(input) {
    requireOwnerAal2();
    const applicantName = String(input.name || '').trim();
    const mobile = String(input.mobile || '').replace(/\D/g, '');
    const service = String(input.service || '').trim();
    const email = String(input.email || '').trim();
    const notes = String(input.notes || '').trim();
    if (!applicantName || applicantName.length > 100) throw new Error('Enter a customer name up to 100 characters.');
    if (!/^[6-9][0-9]{9}$/.test(mobile)) throw new Error('Enter a valid 10-digit Indian mobile number.');
    if (!service || service.length > 160) throw new Error('Choose a service up to 160 characters.');
    if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw new Error('Enter a valid email address.');
    if (notes.length > 8000) throw new Error('Request details must be 8,000 characters or fewer.');
    const result = await request('/rest/v1/customer_applications', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: {
        owner_id: account.id,
        service,
        applicant_name: applicantName,
        mobile,
        contact_email: email,
        notes: ['Owner-only walk-in entry; not linked to a customer portal account.', notes].filter(Boolean).join('\n')
      }
    });
    const application = Array.isArray(result) ? result[0] : result;
    if (!application?.id) throw new Error('Walk-in request could not be saved.');
    return { requestId: application.id, applicationNumber: application.application_number || ('PSC-' + application.id.replace(/-/g, '').toUpperCase()) };
  }

  async function notifyOwnerOfNewCustomer() {
    if (!account || isOwnerEmail(account.email)) return { sent: false, reason: 'not_customer' };
    const response = await fetch(url + '/functions/v1/notify-new-website-customer', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + await getToken(), 'Content-Type': 'application/json' },
      body: '{}',
      cache: 'no-store'
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 503 && result.reason === 'not_configured') return { sent: false, reason: 'not_configured' };
    if (!response.ok) throw new Error(result.error || 'The new customer was saved on the website, but the owner alert could not be confirmed.');
    return result;
  }

  async function notifyOwnerOfWebsiteRequest(requestId) {
    if (!account || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account before requesting a generic owner alert.');
    const id = String(requestId || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      throw new Error('This request reference is not valid. Your request remains saved on the website.');
    }
    const response = await fetch(url + '/functions/v1/notify-consented-application', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + await getToken(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: id }),
      cache: 'no-store'
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 503 && result.reason === 'not_configured') return { sent: false, reason: 'not_configured' };
    if (response.status === 429) throw new Error('WhatsApp alerts are temporarily limited. Your request remains saved on the website.');
    if (!response.ok) throw new Error(result.error || 'The generic owner alert could not be confirmed. Your request remains saved on the website.');
    return result;
  }

  async function listPublicCustomerReviews() {
    return request('/rest/v1/customer_reviews?select=id,display_name,rating,review_text,created_at&moderation_status=eq.approved&public_consent=eq.true&rating=gte.4&order=created_at.desc&limit=12', { auth: false });
  }

  async function submitCustomerReview(input) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account before submitting a review.');
    const displayName = String(input.displayName || '').trim();
    const reviewText = String(input.reviewText || '').trim();
    const rating = Number(input.rating);
    const words = reviewText.split(/\s+/).filter(Boolean).length;
    if (!displayName || displayName.length > 80) throw new Error('Enter a display name up to 80 characters.');
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('Choose a rating from 1 to 5 stars.');
    if (reviewText.length < 1 || reviewText.length > 3000 || words < 50) throw new Error('Write at least 50 words, up to 3,000 characters.');
    const publicConsent = input.publicConsent === true;
    if (rating >= 4 && !publicConsent) throw new Error('Consent is required before a 4- or 5-star review can be considered for public display.');
    return request('/rest/v1/customer_reviews', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: { customer_id: account.id, display_name: displayName, rating, review_text: reviewText, public_consent: rating >= 4 && publicConsent, moderation_status: 'pending' }
    });
  }

  async function listOwnerCustomerReviews() {
    requireOwnerAal2();
    return request('/rest/v1/customer_reviews?select=id,display_name,rating,review_text,public_consent,moderation_status,created_at&moderation_status=eq.pending&order=created_at.asc&limit=100');
  }

  async function moderateCustomerReview(reviewId, moderationStatus) {
    requireOwnerAal2();
    const id = String(reviewId || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new Error('Review reference is not valid.');
    if (!['approved', 'rejected'].includes(moderationStatus)) throw new Error('Choose approve or reject.');
    return request('/rest/v1/customer_reviews?id=eq.' + encodeURIComponent(id) + '&moderation_status=eq.pending', {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: { moderation_status: moderationStatus }
    });
  }

  async function listApplications() {
    if (!account) throw new Error('Sign in first to view your requests.');
    return request('/rest/v1/customer_applications?select=id,application_number,service,applicant_name,mobile,contact_email,notes,status,created_at,updated_at,deleted_at,location_latitude,location_longitude,location_accuracy_m,location_sharing_consented,location_captured_at,customer_documents(id,original_name,object_path,media_type,file_size_bytes,created_at,deleted_at)&owner_id=eq.' + encodeURIComponent(account.id) + '&order=created_at.desc');
  }

  function validateCustomerApplicationId(applicationId) {
    const id = String(applicationId || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Application reference is not valid.');
    return id;
  }

  async function updateMyApplication(applicationId, input) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account to edit requests.');
    const id = validateCustomerApplicationId(applicationId);
    const applicantName = String(input.applicantName || '').trim();
    const mobile = String(input.mobile || '').replace(/\D/g, '');
    const contactEmail = String(input.contactEmail || '').trim();
    const notes = String(input.notes || '').trim();
    if (applicantName.length < 2 || applicantName.length > 120) throw new Error('Enter a name between 2 and 120 characters.');
    if (!/^[6-9][0-9]{9}$/.test(mobile)) throw new Error('Enter a valid 10-digit Indian mobile number.');
    if (contactEmail.length > 254 || (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) throw new Error('Enter a valid email address.');
    if (notes.length > 5000) throw new Error('Request notes must be 5,000 characters or fewer.');
    return submitCustomerChangeRequest('application', id, 'update', {
      applicant_name: applicantName, mobile, contact_email: contactEmail || null, notes
    });
  }

  async function archiveMyApplication(applicationId) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account to manage requests.');
    return submitCustomerChangeRequest('application', validateCustomerApplicationId(applicationId), 'archive');
  }

  async function restoreMyApplication(applicationId) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account to manage requests.');
    return submitCustomerChangeRequest('application', validateCustomerApplicationId(applicationId), 'restore');
  }

  async function archiveMyDocument(documentId, applicationId) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account to manage documents.');
    const document = String(documentId || '');
    if (!/^[0-9a-f-]{36}$/i.test(document)) throw new Error('Document reference is not valid.');
    validateCustomerApplicationId(applicationId);
    return submitCustomerChangeRequest('document', document, 'archive');
  }

  async function restoreMyDocument(documentId, applicationId) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account to manage documents.');
    const document = String(documentId || '');
    if (!/^[0-9a-f-]{36}$/i.test(document)) throw new Error('Document reference is not valid.');
    validateCustomerApplicationId(applicationId);
    return submitCustomerChangeRequest('document', document, 'restore');
  }

  async function createCustomerDataAccessRequest(requestType, payload = {}) {
    requireCustomerChangeActor();
    if (!['export', 'import_profile'].includes(requestType)) throw new Error('Choose a supported account data request.');
    const safePayload = requestType === 'export' ? {} : { profile: payload && payload.profile };
    if (requestType === 'import_profile' && (!safePayload.profile || typeof safePayload.profile !== 'object' || Array.isArray(safePayload.profile))) {
      throw new Error('Choose a valid Punjab CSC profile backup file.');
    }
    const result = await request('/rest/v1/customer_data_access_requests', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: { customer_id: account.id, request_type: requestType, payload: safePayload }
    });
    const row = Array.isArray(result) ? result[0] : result;
    if (!row?.id) throw new Error('Your request could not be sent for owner approval.');
    return row;
  }

  async function listMyCustomerDataAccessRequests() {
    requireCustomerChangeActor();
    return request('/rest/v1/customer_data_access_requests?select=id,request_type,status,requested_at,reviewed_at,review_note,fulfilled_at&customer_id=eq.' + encodeURIComponent(account.id) + '&order=requested_at.desc&limit=30');
  }

  async function consumeCustomerExportRequest(requestId) {
    requireCustomerChangeActor();
    if (!/^[0-9a-f-]{36}$/i.test(String(requestId || ''))) throw new Error('Download request reference is invalid.');
    const result = await request('/rest/v1/rpc/consume_customer_data_export_request', { method: 'POST', body: { p_request_id: requestId } });
    if (result !== true) throw new Error('Owner approval is missing or this download request was already used.');
    return exportMyData();
  }

  async function applyCustomerProfileImport(requestId) {
    requireCustomerChangeActor();
    if (!/^[0-9a-f-]{36}$/i.test(String(requestId || ''))) throw new Error('Import request reference is invalid.');
    return request('/rest/v1/rpc/apply_customer_profile_import', { method: 'POST', body: { p_request_id: requestId } });
  }

  async function listOwnerCustomerDataAccessRequests() {
    requireOwnerAal2();
    return request('/rest/v1/customer_data_access_requests?select=id,customer_id,request_type,payload,status,requested_at&status=eq.pending&order=requested_at.asc&limit=100');
  }

  async function reviewCustomerDataAccessRequest(requestId, approve, reason = '') {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(requestId || ''))) throw new Error('Data request reference is invalid.');
    return request('/rest/v1/rpc/review_customer_data_access_request', {
      method: 'POST',
      body: { p_request_id: requestId, p_approve: Boolean(approve), p_reason: String(reason || '').slice(0, 500) }
    });
  }

  async function exportMyData() {
    const profile = await getCustomerProfile();
    if (!profile) throw new Error('Create your customer profile before exporting your data.');
    const applications = await listApplications();
    return { username: account.username, profile, applications };
  }

  async function createMyDocumentLink(objectPath) {
    const path = String(objectPath || '');
    if (!account || !path.startsWith(account.id + '/')) throw new Error('This file does not belong to your signed-in account.');
    const segments = path.split('/');
    if (segments.length !== 3 || segments.some(part => !part || part === '.' || part === '..')) throw new Error('This document path is not valid.');
    const records = await request('/rest/v1/customer_documents?select=id,application_id&object_path=eq.' + encodeURIComponent(path) + '&deleted_at=is.null&customer_applications!inner(deleted_at)&customer_applications.deleted_at=is.null&limit=1');
    if (!Array.isArray(records) || records.length !== 1) throw new Error('This document is in Recently deleted or is not available. Restore it first.');
    const encodedPath = segments.map(encodeURIComponent).join('/');
    const result = await request('/storage/v1/object/sign/' + bucket + '/' + encodedPath, {
      method: 'POST', body: { expiresIn: 60 }
    });
    if (!result.signedURL) throw new Error('Could not create a private download link.');
    return result.signedURL.startsWith('http') ? result.signedURL : url + result.signedURL;
  }

  async function downloadCustomerDocument(objectPath) {
    if (!account || !session) throw new Error('Sign in to open your documents.');
    const path = String(objectPath || '');
    const segments = path.split('/');
    if (segments.length !== 3 || segments[0] !== account.id || segments.some((part) => !part || part === '.' || part === '..')) {
      throw new Error('This document does not belong to your account.');
    }
    const encodedPath = segments.map(encodeURIComponent).join('/');
    let response;
    try {
      response = await fetch(url + '/storage/v1/object/authenticated/' + bucket + '/' + encodedPath, {
        headers: { apikey: key, Authorization: 'Bearer ' + await getToken() },
        cache: 'no-store'
      });
    } catch {
      throw new Error('Punjab CSC secure document storage could not be reached.');
    }
    if (!response.ok) throw new Error('Secure document request failed (' + response.status + ').');
    return response.blob();
  }

  async function deleteApplication(applicationId) {
    if (!account || !session || isOwnerEmail(account.email)) throw new Error('Sign in with your customer account to permanently delete a request.');
    const id = validateCustomerApplicationId(applicationId);
    return submitCustomerChangeRequest('application', id, 'delete');
  }

  function tokenClaims() {
    try {
      const part = session && session.access_token.split('.')[1];
      if (!part) return {};
      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
    } catch { return {}; }
  }

  async function listFactors() {
    // Supabase lists a user's MFA factors on GET /auth/v1/user. The
    // /auth/v1/factors route is enrollment-only (POST), so GET returns 405.
    const user = await request('/auth/v1/user');
    const grouped = { all: [], phone: [], totp: [], webauthn: [], recovery_code: [] };
    for (const factor of Array.isArray(user && user.factors) ? user.factors : []) {
      grouped.all.push(factor);
      if (Object.prototype.hasOwnProperty.call(grouped, factor.factor_type)) {
        grouped[factor.factor_type].push(factor);
      }
    }
    return grouped;
  }

  async function enrollAuthenticator() {
    return request('/auth/v1/factors', {
      method: 'POST',
      body: { factor_type: 'totp', friendly_name: 'Punjab CSC owner authenticator' }
    });
  }

  async function challengeAuthenticator(factorId) {
    return request('/auth/v1/factors/' + encodeURIComponent(factorId) + '/challenge', {
      method: 'POST', body: {}
    });
  }

  async function verifyAuthenticator(factorId, challengeId, code) {
    const result = await request('/auth/v1/factors/' + encodeURIComponent(factorId) + '/verify', {
      method: 'POST',
      body: { challenge_id: challengeId, code: String(code).replace(/\D/g, '') }
    });
    if (result && result.access_token) setSession(result, account && account.username || '');
    return result;
  }

  async function removeAuthenticator(factorId) {
    return request('/auth/v1/factors/' + encodeURIComponent(factorId), { method: 'DELETE' });
  }

  async function listOwnerApplications() {
    if (!account || !isOwnerEmail(account.email) || tokenClaims().aal !== 'aal2') {
      throw new Error('Owner applications require the Punjab CSC owner account and Google Authenticator verification.');
    }
    return request('/rest/v1/customer_applications?select=id,application_number,service,applicant_name,mobile,contact_email,notes,status,created_at,deleted_at,location_latitude,location_longitude,location_accuracy_m,location_sharing_consented,location_captured_at,customer_documents(id,original_name,object_path,media_type,file_size_bytes,deleted_at)&order=created_at.desc');
  }

  async function listPublicOffers() {
    const now = encodeURIComponent(new Date().toISOString());
    return request('/rest/v1/site_offers?select=id,title,message,button_label,starts_at,ends_at&active=eq.true&starts_at=lte.' + now + '&ends_at=gt.' + now + '&order=starts_at.desc&limit=1', { auth: false });
  }

  async function listOwnerCustomerDirectory() {
    requireOwnerAal2();
    return request('/rest/v1/rpc/owner_customer_directory', { method: 'POST', body: {} });
  }

  async function createOwnerCustomerProfilePhotoLink(userId, objectPath) {
    requireOwnerAal2();
    const customerId = String(userId || '');
    const path = String(objectPath || '');
    const segments = path.split('/');
    if (!/^[0-9a-f-]{36}$/i.test(customerId) || segments.length !== 3
        || segments[0] !== customerId || segments[1] !== 'profile'
        || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(segments[2])) {
      throw new Error('This customer profile photo reference is invalid.');
    }
    const profile = await request('/rest/v1/customer_profiles?select=user_id&user_id=eq.'
      + encodeURIComponent(customerId) + '&profile_photo_path=eq.' + encodeURIComponent(path) + '&limit=1');
    if (!Array.isArray(profile) || profile.length !== 1) throw new Error('This private customer photo is no longer available.');
    const encodedPath = segments.map(encodeURIComponent).join('/');
    const signed = await request('/storage/v1/object/sign/' + profilePhotoBucket + '/' + encodedPath, {
      method: 'POST', body: { expiresIn: 60 }
    });
    if (!signed.signedURL) throw new Error('Could not create a private profile photo link.');
    return signed.signedURL.startsWith('http') ? signed.signedURL : url + signed.signedURL;
  }

  async function setOwnerCustomerActive(userId, active, note = '') {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(userId || ''))) throw new Error('Customer account reference is invalid.');
    return request('/rest/v1/rpc/owner_set_customer_account_active', {
      method: 'POST',
      body: { p_customer_id: userId, p_active: Boolean(active), p_note: String(note || '').slice(0, 500) }
    });
  }

  async function deleteOwnerCustomerAccount(userId) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(userId || ''))) throw new Error('Customer account reference is invalid.');
    return request('/functions/v1/owner-customer-admin', {
      method: 'POST',
      body: { action: 'delete', userId }
    });
  }

  async function listOwnerCustomersSince(isoTime) {
    requireOwnerAal2();
    return request('/rest/v1/customer_profiles?select=created_at&created_at=gte.' + encodeURIComponent(isoTime));
  }

  async function listOwnerOffers() {
    requireOwnerAal2();
    return request('/rest/v1/site_offers?select=id,title,message,button_label,starts_at,ends_at,active,created_at&order=starts_at.desc');
  }

  async function saveOwnerOffer(offer) {
    requireOwnerAal2();
    const values = {
      title: String(offer.title || '').trim(),
      message: String(offer.message || '').trim(),
      button_label: String(offer.buttonLabel || 'Ask on WhatsApp').trim(),
      starts_at: offer.startsAt,
      ends_at: offer.endsAt,
      active: Boolean(offer.active)
    };
    if (!values.title || values.title.length > 100 || !values.message || values.message.length > 280 || values.button_label.length > 36 || !(Date.parse(values.starts_at) < Date.parse(values.ends_at))) {
      throw new Error('Check the offer title, 280-character message, and start/end times.');
    }
    return request('/rest/v1/site_offers', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: { ...values, created_by: account.id }
    });
  }

  async function updateOwnerOffer(offerId, active) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(offerId || ''))) throw new Error('Offer reference is not valid.');
    return request('/rest/v1/site_offers?id=eq.' + encodeURIComponent(offerId), {
      method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { active: Boolean(active) }
    });
  }

  async function deleteOwnerOffer(offerId) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(offerId || ''))) throw new Error('Offer reference is not valid.');
    return request('/rest/v1/site_offers?id=eq.' + encodeURIComponent(offerId), { method: 'DELETE' });
  }

  async function listOwnerRefunds() {
    requireOwnerAal2();
    return request('/rest/v1/manual_refunds?select=id,application_id,amount_paise,method,status,reason,payment_reference,owner_notes,created_at,customer_applications(applicant_name,mobile,service)&order=created_at.desc');
  }

  async function createOwnerRefund(input) {
    requireOwnerAal2();
    const amountPaise = Math.round(Number(input.amountRupees) * 100);
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 1 || amountPaise > 1000000000) throw new Error('Enter a valid refund amount in rupees.');
    const method = String(input.method || '');
    if (!['upi', 'cash', 'bank_transfer', 'other'].includes(method)) throw new Error('Choose a refund method.');
    const reason = String(input.reason || '').trim();
    if (!reason || reason.length > 500) throw new Error('Add a short refund reason (up to 500 characters).');
    const applicationId = String(input.applicationId || '');
    if (applicationId && !/^[0-9a-f-]{36}$/i.test(applicationId)) throw new Error('Application reference is not valid.');
    const row = {
      application_id: applicationId || null,
      amount_paise: amountPaise,
      method,
      reason,
      payment_reference: String(input.paymentReference || '').trim().slice(0, 160) || null,
      owner_notes: String(input.ownerNotes || '').trim().slice(0, 1000),
      created_by: account.id
    };
    return request('/rest/v1/manual_refunds', { method: 'POST', headers: { Prefer: 'return=representation' }, body: row });
  }

  async function updateOwnerRefundStatus(refundId, status) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(refundId || ''))) throw new Error('Refund reference is not valid.');
    if (!['pending', 'approved', 'processed', 'declined'].includes(status)) throw new Error('Choose a valid refund status.');
    return request('/rest/v1/manual_refunds?id=eq.' + encodeURIComponent(refundId), {
      method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status, updated_at: new Date().toISOString() }
    });
  }

  async function listOwnerActivity() {
    requireOwnerAal2();
    return request('/rest/v1/customer_activity?select=id,event_type,application_id,offer_id,refund_id,details,created_at&order=created_at.desc&limit=50');
  }

  function ownerRecords(table, select, order = 'created_at.desc') {
    requireOwnerAal2();
    return request('/rest/v1/' + table + '?select=' + encodeURIComponent(select) + '&owner_id=eq.' + encodeURIComponent(account.id) + '&order=' + encodeURIComponent(order));
  }

  async function getOwnerSettings() {
    requireOwnerAal2();
    const rows = await request('/rest/v1/owner_center_settings?select=settings&owner_id=eq.' + encodeURIComponent(account.id) + '&limit=1');
    return rows[0]?.settings && typeof rows[0].settings === 'object' ? rows[0].settings : null;
  }

  function normalizeSiteAppearance(value) {
    const colors = value?.colors;
    const sections = value?.sections;
    const colorKeys = ['base', 'surface', 'text', 'accent'];
    const sectionKeys = ['homeVisit', 'documents', 'news', 'reviews', 'about', 'chatbot'];
    if (!colors || typeof colors !== 'object' || !sections || typeof sections !== 'object') {
      throw new Error('Save all website appearance colors and section choices.');
    }
    const cleanColors = {};
    for (const field of colorKeys) {
      const color = String(colors[field] || '').toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(color)) throw new Error('Choose a valid color for ' + field + '.');
      cleanColors[field] = color;
    }
    const cleanSections = {};
    for (const field of sectionKeys) {
      if (typeof sections[field] !== 'boolean') throw new Error('Choose whether to show each website section.');
      cleanSections[field] = sections[field];
    }
    const layout = String(value.layout || 'responsive');
    if (!['responsive', 'single-column'].includes(layout)) throw new Error('Choose a supported website layout.');
    const publicFees = {};
    if (value.publicFees && typeof value.publicFees === 'object' && !Array.isArray(value.publicFees)) {
      const entries = Object.entries(value.publicFees);
      if (entries.length > 80) throw new Error('Reduce the number of public service totals before publishing.');
      for (const [name, amount] of entries) {
        const label = String(name || '').trim();
        const total = Number(amount);
        if (!label || label.length > 120 || !Number.isFinite(total) || total < 0 || total > 10000000) {
          throw new Error('A public service total is not valid. Check the owner rate list.');
        }
        publicFees[label] = Math.round(total * 100) / 100;
      }
    }
    const branches = [];
    if (Array.isArray(value.branches)) {
      if (value.branches.length > 100) throw new Error('Publish no more than 100 verified branch locations.');
      for (const branch of value.branches) {
        if (!branch || typeof branch !== 'object' || branch.kind !== 'physical' || branch.isActive !== true || branch.showPublic !== true || branch.isMain === true || branch.verified !== true) continue;
        const clean = {};
        for (const field of ['id', 'name', 'district', 'block', 'address', 'managerName', 'phone']) {
          const text = String(branch[field] || '').trim();
          if (text.length > ({ id: 80, name: 100, district: 100, block: 100, address: 240, managerName: 100, phone: 24 }[field])) throw new Error('A published branch field is too long.');
          if (text) clean[field] = text;
        }
        if (!clean.id || !clean.name || !clean.district || !clean.address) throw new Error('Each public branch needs a name, district and verified address.');
        if (clean.phone && !/^\+?[0-9 ()-]{7,24}$/.test(clean.phone)) throw new Error('A published branch phone number is not valid.');
        clean.kind = 'physical';
        clean.isActive = true;
        clean.showPublic = true;
        clean.isMain = false;
        clean.verified = true;
        for (const field of ['latitude', 'longitude']) {
          if (branch[field] === '' || branch[field] === null || branch[field] === undefined) continue;
          const coordinate = Number(branch[field]);
          const min = field === 'latitude' ? 27 : 73;
          const max = field === 'latitude' ? 33 : 78;
          if (!Number.isFinite(coordinate) || coordinate < min || coordinate > max) throw new Error('A published branch map location is outside Punjab.');
          clean[field] = Math.round(coordinate * 1000000) / 1000000;
        }
        branches.push(clean);
      }
    }
    return { colors: cleanColors, sections: cleanSections, layout, publicFees, branches };
  }

  async function getPublicAppearance() {
    const rows = await request('/rest/v1/site_appearance?select=settings&id=eq.1&limit=1', { auth: false });
    return Array.isArray(rows) && rows[0]?.settings ? normalizeSiteAppearance(rows[0].settings) : null;
  }

  async function publishSiteAppearance(value) {
    requireOwnerAal2();
    const settings = normalizeSiteAppearance(value);
    await request('/rest/v1/site_appearance?on_conflict=id', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: { id: 1, settings, updated_at: new Date().toISOString() }
    });
    return settings;
  }

  async function saveOwnerSettings(settings) {
    requireOwnerAal2();
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('Settings are not valid.');
    const serialized = JSON.stringify(settings);
    if (serialized.length > 700000) throw new Error('The saved settings are too large. Reduce the QR image before saving.');
    await request('/rest/v1/owner_center_settings?on_conflict=owner_id', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: { owner_id: account.id, settings, updated_at: new Date().toISOString() }
    });
    return settings;
  }

  async function listOwnerPayments() {
    return ownerRecords('owner_payment_records', 'id,application_id,service_name,government_fee_paise,service_charge_paise,total_amount_paise,status,method,payment_reference,notes,created_at,paid_at,customer_applications(applicant_name,mobile)', 'created_at.desc');
  }

  async function createOwnerPayment(input) {
    requireOwnerAal2();
    const toPaise = (value, label) => {
      const amount = Number(value);
      if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) throw new Error(label + ' must be a valid rupee amount.');
      return Math.round(amount * 100);
    };
    const service = String(input.serviceName || '').trim();
    if (!service || service.length > 180) throw new Error('Choose the service for this payment record.');
    const applicationId = String(input.applicationId || '');
    if (applicationId && !/^[0-9a-f-]{36}$/i.test(applicationId)) throw new Error('Application reference is not valid.');
    const body = {
      owner_id: account.id,
      application_id: applicationId || null,
      service_name: service,
      government_fee_paise: toPaise(input.governmentFeeRupees || 0, 'Government fee'),
      service_charge_paise: toPaise(input.serviceChargeRupees || 0, 'Service charge'),
      notes: String(input.notes || '').trim().slice(0, 500)
    };
    if (body.government_fee_paise + body.service_charge_paise <= 0) throw new Error('Enter a government fee or service charge above zero.');
    return request('/rest/v1/owner_payment_records', { method: 'POST', headers: { Prefer: 'return=representation' }, body });
  }

  async function updateOwnerPayment(id, status, method, paymentReference) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) throw new Error('Payment record reference is not valid.');
    if (!['due', 'paid', 'cancelled'].includes(status)) throw new Error('Choose a valid payment status.');
    if (status === 'paid' && !['upi', 'cash', 'bank_transfer', 'card', 'other'].includes(method)) throw new Error('Choose how the payment was received.');
    return request('/rest/v1/owner_payment_records?id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id), {
      method: 'PATCH', headers: { Prefer: 'return=minimal' },
      body: { status, method: status === 'paid' ? method : null, payment_reference: String(paymentReference || '').trim().slice(0, 160) || null, paid_at: status === 'paid' ? new Date().toISOString() : null }
    });
  }

  async function listOwnerExpenses() {
    return ownerRecords('owner_business_expenses', 'id,category,amount_paise,spent_on,notes,created_at', 'spent_on.desc');
  }

  async function createOwnerExpense(input) {
    requireOwnerAal2();
    const category = String(input.category || '').trim();
    const amount = Math.round(Number(input.amountRupees) * 100);
    if (!category || category.length > 80) throw new Error('Choose an expense category (up to 80 characters).');
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 100000000000) throw new Error('Enter a valid expense amount.');
    const spentOn = String(input.spentOn || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOn)) throw new Error('Choose the expense date.');
    return request('/rest/v1/owner_business_expenses', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { owner_id: account.id, category, amount_paise: amount, spent_on: spentOn, notes: String(input.notes || '').trim().slice(0, 500) } });
  }

  async function deleteOwnerExpense(id) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) throw new Error('Expense reference is not valid.');
    return request('/rest/v1/owner_business_expenses?id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id), { method: 'DELETE' });
  }

  async function listOwnerInventory() {
    return ownerRecords('owner_inventory_items', 'id,item_name,quantity,unit,low_stock_at,unit_cost_paise,updated_at', 'item_name.asc');
  }

  async function saveOwnerInventoryItem(input) {
    requireOwnerAal2();
    const itemName = String(input.itemName || '').trim();
    const quantity = Number(input.quantity), threshold = Number(input.lowStockAt);
    const cost = input.unitCostRupees === '' || input.unitCostRupees === undefined ? null : Math.round(Number(input.unitCostRupees) * 100);
    if (!itemName || itemName.length > 120) throw new Error('Enter an item name (up to 120 characters).');
    if (!Number.isFinite(quantity) || quantity < 0 || quantity > 1000000000 || !Number.isFinite(threshold) || threshold < 0 || threshold > 1000000000) throw new Error('Enter a valid stock quantity and low-stock threshold.');
    if (cost !== null && (!Number.isSafeInteger(cost) || cost < 0 || cost > 100000000000)) throw new Error('Enter a valid item cost.');
    return request('/rest/v1/owner_inventory_items?on_conflict=owner_id,item_name', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: { owner_id: account.id, item_name: itemName, quantity, unit: String(input.unit || 'pieces').trim().slice(0, 24) || 'pieces', low_stock_at: threshold, unit_cost_paise: cost, updated_at: new Date().toISOString() }
    });
  }

  async function deleteOwnerInventoryItem(id) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) throw new Error('Inventory record reference is not valid.');
    return request('/rest/v1/owner_inventory_items?id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id), { method: 'DELETE' });
  }

  async function listOwnerReminders() {
    return ownerRecords('owner_reminders', 'id,reminder_type,title,due_on,official_url,notes,completed,created_at', 'due_on.asc');
  }

  async function createOwnerReminder(input) {
    requireOwnerAal2();
    const title = String(input.title || '').trim(), dueOn = String(input.dueOn || '');
    const reminderType = String(input.reminderType || 'other');
    if (!title || title.length > 160) throw new Error('Enter a reminder title (up to 160 characters).');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) throw new Error('Choose the reminder date.');
    if (!['job','scholarship','tax','insurance','puc','licence','followup','other'].includes(reminderType)) throw new Error('Choose a valid reminder type.');
    const officialUrl = String(input.officialUrl || '').trim();
    if (officialUrl && (!officialUrl.startsWith('https://') || officialUrl.length > 2048)) throw new Error('Use a valid HTTPS official link.');
    return request('/rest/v1/owner_reminders', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { owner_id: account.id, reminder_type: reminderType, title, due_on: dueOn, official_url: officialUrl, notes: String(input.notes || '').trim().slice(0, 600) } });
  }

  async function updateOwnerReminder(id, completed) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) throw new Error('Reminder reference is not valid.');
    return request('/rest/v1/owner_reminders?id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { completed: Boolean(completed), updated_at: new Date().toISOString() } });
  }

  async function deleteOwnerReminder(id) {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) throw new Error('Reminder reference is not valid.');
    return request('/rest/v1/owner_reminders?id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id), { method: 'DELETE' });
  }

  async function listOwnerPcSessions() {
    return ownerRecords('owner_pc_sessions', 'id,computer_label,hourly_rate_paise,started_at,ended_at,total_amount_paise,status,created_at', 'started_at.desc');
  }

  async function startOwnerPcSession(input) {
    requireOwnerAal2();
    const label = String(input.computerLabel || '').trim();
    const rate = Math.round(Number(input.hourlyRateRupees || 0) * 100);
    if (!label || label.length > 40) throw new Error('Enter a computer label (up to 40 characters).');
    if (!Number.isSafeInteger(rate) || rate < 0 || rate > 10000000000) throw new Error('Enter a valid hourly rate.');
    return request('/rest/v1/owner_pc_sessions', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { owner_id: account.id, computer_label: label, hourly_rate_paise: rate } });
  }

  async function endOwnerPcSession(id, status = 'ended') {
    requireOwnerAal2();
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) throw new Error('Computer session reference is not valid.');
    if (!['ended', 'cancelled'].includes(status)) throw new Error('Choose a valid computer session status.');
    const now = new Date();
    const sessions = await request('/rest/v1/owner_pc_sessions?select=id,started_at,hourly_rate_paise&id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id) + '&status=eq.running&limit=1');
    const sessionRow = sessions[0];
    if (!sessionRow) throw new Error('This session is already closed or unavailable. Refresh the dashboard.');
    const seconds = Math.max(0, (now.getTime() - Date.parse(sessionRow.started_at)) / 1000);
    const amount = status === 'ended' ? Math.ceil(seconds * Number(sessionRow.hourly_rate_paise || 0) / 3600) : 0;
    return request('/rest/v1/owner_pc_sessions?id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id) + '&status=eq.running', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { ended_at: now.toISOString(), status, total_amount_paise: amount } });
  }

  async function listOwnerDashboardActivity() {
    requireOwnerAal2();
    return request('/rest/v1/owner_dashboard_activity?select=id,event_type,entity_id,details,created_at&owner_id=eq.' + encodeURIComponent(account.id) + '&order=created_at.desc&limit=50');
  }

  async function recordOwnerDashboardActivity(eventType, entityId, details = {}) {
    requireOwnerAal2();
    const type = String(eventType || '').trim();
    if (!type || type.length > 80) return;
    await request('/rest/v1/owner_dashboard_activity', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { owner_id: account.id, actor_id: account.id, event_type: type, entity_id: /^[0-9a-f-]{36}$/i.test(String(entityId || '')) ? entityId : null, details: details && typeof details === 'object' && !Array.isArray(details) ? details : {} } });
  }

  function requireOwnerAal2() {
    if (!account || !isOwnerEmail(account.email) || tokenClaims().aal !== 'aal2') {
      throw new Error('Owner dashboard data requires the Punjab CSC owner account and Google Authenticator verification.');
    }
  }

  async function updateApplicationStatus(applicationId, status) {
    if (!['new', 'in_review', 'waiting_customer', 'completed', 'cancelled'].includes(status)) throw new Error('Choose a valid application status.');
    return request('/rest/v1/customer_applications?id=eq.' + encodeURIComponent(applicationId), {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: { status }
    });
  }

  async function createOwnerDocumentLink(objectPath) {
    const path = String(objectPath || '').split('/').map(encodeURIComponent).join('/');
    if (!path || !account || !isOwnerEmail(account.email) || tokenClaims().aal !== 'aal2') {
      throw new Error('Owner file access requires Google Authenticator verification.');
    }
    const result = await request('/storage/v1/object/sign/' + bucket + '/' + path, {
      method: 'POST', body: { expiresIn: 60 }
    });
    if (!result.signedURL) throw new Error('Could not create a private document link.');
    return result.signedURL.startsWith('http') ? result.signedURL : url + result.signedURL;
  }

  function validateOwnerCertificateId(value) {
    const id = String(value || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Certificate reference is not valid.');
    return id;
  }

  function validateOwnerCertificatePath(value) {
    const path = String(value || '');
    const segments = path.split('/');
    if (segments.length !== 2 || segments[0] !== account.id || !/^[0-9a-f-]{36}\.(pdf|jpg|png)$/i.test(segments[1])) {
      throw new Error('This certificate file is not available in your owner account.');
    }
    return segments.map(encodeURIComponent).join('/');
  }

  async function getOwnerCertificateRecord(certificateId) {
    requireOwnerAal2();
    const id = validateOwnerCertificateId(certificateId);
    const rows = await request('/rest/v1/owner_business_certificates?select=id,owner_id,title,category,issuer,issued_on,expires_on,object_path,mime_type,file_size_bytes,created_at&id=eq.' + encodeURIComponent(id) + '&owner_id=eq.' + encodeURIComponent(account.id) + '&limit=1');
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) throw new Error('Certificate not found in this owner account.');
    validateOwnerCertificatePath(row.object_path);
    return row;
  }

  async function listOwnerCertificates() {
    requireOwnerAal2();
    return request('/rest/v1/owner_business_certificates?select=id,title,category,issuer,issued_on,expires_on,mime_type,file_size_bytes,created_at&owner_id=eq.' + encodeURIComponent(account.id) + '&order=created_at.desc&limit=100');
  }

  async function uploadOwnerCertificate(input) {
    requireOwnerAal2();
    const categories = ['csc_certificate', 'business_registration', 'identity', 'bank', 'address', 'other'];
    const title = String(input.title || '').replace(/[\\u0000-\\u001f\\u007f]/g, '').trim();
    const category = String(input.category || '');
    const issuer = String(input.issuer || '').replace(/[\\u0000-\\u001f\\u007f]/g, '').trim();
    const issuedOn = String(input.issuedOn || '').trim() || null;
    const expiresOn = String(input.expiresOn || '').trim() || null;
    const file = input.file;
    if (title.length < 2 || title.length > 120) throw new Error('Enter a document name between 2 and 120 characters.');
    if (!categories.includes(category)) throw new Error('Choose a valid certificate type.');
    if (issuer.length > 120) throw new Error('Issuer name must be 120 characters or fewer.');
    const validDate = value => value === null || (/^\\d{4}-\\d{2}-\\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + 'T00:00:00Z')));
    if (!validDate(issuedOn) || !validDate(expiresOn) || (issuedOn && expiresOn && expiresOn < issuedOn)) throw new Error('Check the certificate issue and expiry dates.');
    if (!file || typeof file.size !== 'number' || file.size < 1 || file.size > 10485760) throw new Error('Choose a file smaller than 10 MB.');
    const extensions = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
    const extension = extensions[file.type];
    if (!extension) throw new Error('Only PDF, JPG and PNG files are allowed.');
    const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const isPdf = extension === 'pdf' && String.fromCharCode(...signature.slice(0, 5)) === '%PDF-';
    const isJpeg = extension === 'jpg' && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
    const isPng = extension === 'png' && signature.length >= 8 && [137,80,78,71,13,10,26,10].every((byte, index) => signature[index] === byte);
    if (!isPdf && !isJpeg && !isPng) throw new Error('The file contents do not match its PDF, JPG or PNG type.');
    const objectPath = account.id + '/' + crypto.randomUUID() + '.' + extension;
    const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
    await request('/storage/v1/object/' + ownerCertificateBucket + '/' + encodedPath, {
      method: 'POST',
      body: file,
      contentType: file.type,
      headers: { 'x-upsert': 'false', 'cache-control': '3600' }
    });
    try {
      const rows = await request('/rest/v1/owner_business_certificates', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: {
          owner_id: account.id,
          title,
          category,
          issuer: issuer || null,
          issued_on: issuedOn,
          expires_on: expiresOn,
          object_path: objectPath,
          mime_type: file.type,
          file_size_bytes: file.size
        }
      });
      return Array.isArray(rows) ? rows[0] : rows;
    } catch (error) {
      await request('/storage/v1/object/' + ownerCertificateBucket, {
        method: 'DELETE',
        body: { prefixes: [objectPath] }
      }).catch(() => {});
      throw error;
    }
  }

  async function createOwnerCertificateLink(certificateId) {
    const row = await getOwnerCertificateRecord(certificateId);
    const path = validateOwnerCertificatePath(row.object_path);
    const result = await request('/storage/v1/object/sign/' + ownerCertificateBucket + '/' + path, {
      method: 'POST',
      body: { expiresIn: 60 }
    });
    if (!result.signedURL) throw new Error('Could not create a private certificate link.');
    return result.signedURL.startsWith('http') ? result.signedURL : url + result.signedURL;
  }

  async function deleteOwnerCertificate(certificateId) {
    const row = await getOwnerCertificateRecord(certificateId);
    await request('/storage/v1/object/' + ownerCertificateBucket, {
      method: 'DELETE',
      body: { prefixes: [row.object_path] }
    });
    await request('/rest/v1/owner_business_certificates?id=eq.' + encodeURIComponent(row.id) + '&owner_id=eq.' + encodeURIComponent(account.id), {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' }
    });
    return true;
  }

  async function signOut() {
    if (session && session.access_token) {
      await fetch(url + '/auth/v1/logout', {
        method: 'POST',
        headers: { apikey: key, Authorization: 'Bearer ' + session.access_token },
        cache: 'no-store'
      }).catch(() => {});
    }
    session = null;
    account = null;
  }

  window.DeepCSCBackend = Object.freeze({
    auth,
    getCustomerProfile,
    saveCustomerProfile,
    uploadCustomerProfilePhoto,
    downloadCustomerProfilePhoto,
    deleteOwnCustomerAccount,
    listMyCustomerChangeRequests,
    listOwnerCustomerChanges,
    removeFilesForCustomerChange,
    reviewCustomerChangeRequest,
    requestRecoveryEmailVerification,
    requestPasswordRecovery,
    changeCustomerPassword,
    updatePassword,
    initialize,
    getAccount: () => account,
    createApplication,
    createOwnerApplication,
    exportMyData,
    createCustomerDataAccessRequest,
    listMyCustomerDataAccessRequests,
    consumeCustomerExportRequest,
    applyCustomerProfileImport,
    listOwnerCustomerDataAccessRequests,
    reviewCustomerDataAccessRequest,
    updateMyApplication,
    archiveMyApplication,
    restoreMyApplication,
    archiveMyDocument,
    restoreMyDocument,
    createMyDocumentLink,
    notifyOwnerOfNewCustomer,
    notifyOwnerOfWebsiteRequest,
    listPublicCustomerReviews,
    submitCustomerReview,
    listOwnerCustomerReviews,
    moderateCustomerReview,
    listApplications,
    downloadCustomerDocument,
    deleteApplication,
    listFactors,
    enrollAuthenticator,
    challengeAuthenticator,
    verifyAuthenticator,
    removeAuthenticator,
    getAssuranceLevel: () => tokenClaims().aal || 'aal1',
    listOwnerApplications,
    listPublicOffers,
    listOwnerCustomersSince,
    listOwnerCustomerDirectory,
    createOwnerCustomerProfilePhotoLink,
    setOwnerCustomerActive,
    deleteOwnerCustomerAccount,
    listOwnerOffers,
    saveOwnerOffer,
    updateOwnerOffer,
    deleteOwnerOffer,
    listOwnerRefunds,
    createOwnerRefund,
    updateOwnerRefundStatus,
    listOwnerActivity,
    getOwnerSettings,
    saveOwnerSettings,
    listOwnerCertificates,
    uploadOwnerCertificate,
    createOwnerCertificateLink,
    deleteOwnerCertificate,
    getPublicAppearance,
    publishSiteAppearance,
    listOwnerPayments,
    createOwnerPayment,
    updateOwnerPayment,
    listOwnerExpenses,
    createOwnerExpense,
    deleteOwnerExpense,
    listOwnerInventory,
    saveOwnerInventoryItem,
    deleteOwnerInventoryItem,
    listOwnerReminders,
    createOwnerReminder,
    updateOwnerReminder,
    deleteOwnerReminder,
    listOwnerPcSessions,
    startOwnerPcSession,
    endOwnerPcSession,
    listOwnerDashboardActivity,
    recordOwnerDashboardActivity,
    updateApplicationStatus,
    createOwnerDocumentLink,
    signOut
  });
})();

