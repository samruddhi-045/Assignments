const authPanel = document.getElementById('auth-panel');
const sessionPanel = document.getElementById('session-panel');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authStatus = document.getElementById('auth-status');
const modeButtons = document.querySelectorAll('[data-mode]');
let session = null;
let expiryTimer = null;
let authBusy = false;

async function request(path, options = {}) {
    const headers = { Accept: 'application/json' };
    if (options.body) headers['Content-Type'] = 'application/json';
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    const response = await fetch(path, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        cache: 'no-store'
    });
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('json') ? await response.json() : null;
    return { ok: response.ok, status: response.status, data };
}

function showAuthStatus(message = '', error = false) {
    authStatus.textContent = message;
    authStatus.classList.toggle('error', error);
    authStatus.hidden = !message;
}

function setAuthBusy(value) {
    authBusy = value;
    authPanel.querySelectorAll('input, button').forEach(control => { control.disabled = value; });
}

function showMode(mode) {
    const registering = mode === 'register';
    loginForm.hidden = registering;
    registerForm.hidden = !registering;
    document.getElementById('auth-title').textContent = registering ? 'Create an account' : 'Sign in';
    document.getElementById('auth-description').textContent = registering
        ? 'New accounts are assigned the USER role.' : 'Use your username and password to start a session.';
    modeButtons.forEach(button => {
        const selected = button.dataset.mode === mode;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
    });
    showAuthStatus();
}

function decodeClaims(token) {
    const payload = token.split('.')[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
}

function clearEndpointResults() {
    for (const id of ['user-result', 'admin-result']) {
        const result = document.getElementById(id);
        result.textContent = '';
        result.hidden = true;
    }
}

function endSession(message = 'Signed out.', error = false) {
    session = null;
    clearInterval(expiryTimer);
    expiryTimer = null;
    clearEndpointResults();
    sessionPanel.hidden = true;
    authPanel.hidden = false;
    loginForm.reset();
    registerForm.reset();
    showMode('login');
    showAuthStatus(message, error);
}

function updateExpiry() {
    if (!session) return;
    const seconds = Math.ceil((session.expiresAt - Date.now()) / 1000);
    if (seconds <= 0) {
        endSession('Your token expired. Please sign in again.', true);
        return;
    }
    document.getElementById('session-expiry').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function openSession(login, username) {
    const claims = decodeClaims(login.accessToken);
    const role = claims.roles.includes('ADMIN') ? 'ADMIN' : 'USER';
    const expiresAt = Math.min(Date.now() + login.expiresIn * 1000, claims.exp * 1000);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) throw new Error('The server returned an expired token.');
    session = { token: login.accessToken, expiresAt };
    document.getElementById('session-title').textContent = `Welcome, ${username}`;
    document.getElementById('session-role').textContent = role;
    document.getElementById('admin-hint').textContent = role === 'ADMIN' ? 'Your token includes the ADMIN role.' : 'A USER token receives HTTP 403 on this endpoint.';
    loginForm.reset();
    registerForm.reset();
    clearEndpointResults();
    authPanel.hidden = true;
    sessionPanel.hidden = false;
    clearInterval(expiryTimer);
    updateExpiry();
    expiryTimer = setInterval(updateExpiry, 1000);
}

registerForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (authBusy) return;
    const fields = new FormData(registerForm);
    const account = {
        username: fields.get('username').trim(),
        email: fields.get('email').trim(),
        password: fields.get('password')
    };
    if (new TextEncoder().encode(account.password).length > 72) {
        showAuthStatus('Password must be at most 72 UTF-8 bytes.', true);
        return;
    }
    setAuthBusy(true);
    showAuthStatus();
    try {
        const result = await request('/api/auth/register', { method: 'POST', body: account });
        if (!result.ok) {
            showAuthStatus(result.status === 409 ? 'That username or email is already registered.'
                : result.data?.detail || `Registration failed (HTTP ${result.status}).`, true);
            return;
        }
        registerForm.reset();
        showMode('login');
        loginForm.elements.namedItem('username').value = result.data.username;
        showAuthStatus('Account created. Sign in with your username and password.');
    } catch {
        showAuthStatus('Could not register. Check that the API is running and try again.', true);
    } finally {
        setAuthBusy(false);
    }
});

loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (authBusy) return;
    const fields = new FormData(loginForm);
    const account = { username: fields.get('username').trim(), password: fields.get('password') };
    setAuthBusy(true);
    showAuthStatus();
    try {
        const login = await request('/api/auth/login', { method: 'POST', body: account });
        if (!login.ok) {
            showAuthStatus(login.status === 401 ? 'Invalid username or password.'
                : login.data?.detail || `Sign-in failed (HTTP ${login.status}).`, true);
            return;
        }
        const verified = await request('/api/user', { token: login.data.accessToken });
        if (!verified.ok) {
            showAuthStatus('The server rejected the access token. Please sign in again.', true);
            return;
        }
        openSession(login.data, verified.data.username);
    } catch {
        showAuthStatus('Could not start the session. Check that the API is running and try again.', true);
    } finally {
        loginForm.elements.namedItem('password').value = '';
        setAuthBusy(false);
    }
});

async function checkEndpoint(path, button, result, requiresToken) {
    const active = session;
    if (requiresToken && !active) return;
    button.disabled = true;
    result.hidden = false;
    result.classList.remove('error');
    result.textContent = 'Checking…';
    try {
        const response = await request(path, { token: requiresToken ? active.token : undefined });
        if (requiresToken && session !== active) return;
        if (requiresToken && response.status === 401) {
            endSession('Your token is no longer valid. Please sign in again.', true);
            return;
        }
        const message = response.data?.message || response.data?.detail || (response.status === 403 ? 'Access forbidden' : 'Request completed');
        result.textContent = `HTTP ${response.status} · ${message}`;
        result.classList.toggle('error', !response.ok);
    } catch {
        if (requiresToken && session !== active) return;
        result.textContent = 'Could not reach the API. Try again.';
        result.classList.add('error');
    } finally {
        button.disabled = false;
    }
}

for (const modeButton of modeButtons) modeButton.addEventListener('click', () => { if (!authBusy) showMode(modeButton.dataset.mode); });
for (const [scope, requiresToken] of [['public', false], ['user', true], ['admin', true]]) {
    const button = document.getElementById(`check-${scope}`);
    const result = document.getElementById(`${scope}-result`);
    button.addEventListener('click', () => checkEndpoint(`/api/${scope}`, button, result, requiresToken));
}
document.getElementById('sign-out').addEventListener('click', () => endSession());
