
/**
 * ============================================
 * MODERN LOGIN SYSTEM - GOOGLE APPS SCRIPT
 * FIXED: Network Error on Login
 * ============================================
 * 
 * Sheet ID: 1GDjjPavLHccSUCNzOZlU6jo-aOy6fdkDM5r074NPDhg
 */

const CONFIG = {
  SHEET_ID: '1GDjjPavLHccSUCNzOZlU6jo-aOy6fdkDM5r074NPDhg',
  SHEET_NAME: 'Sheet1',
  SESSION_TIMEOUT: 30 * 60 * 1000,
  APP_NAME: 'Secure Portal'
};

// ============================================
// WEB APP ENTRY POINTS
// ============================================

function doGet(e) {
  const action = e.parameter.action || 'login';

  if (action === 'logout') {
    return logoutUser();
  }

  if (action === 'dashboard') {
    const session = getSession(e);
    if (session && session.valid) {
      return renderDashboard(session);
    }
    return renderLoginPage('Session expired. Please login again.');
  }

  // Check for existing session
  const session = getSession(e);
  if (session && session.valid) {
    return renderDashboard(session);
  }

  const error = e.parameter.error || '';
  return renderLoginPage(error);
}

function doPost(e) {
  const action = e.parameter.action;

  if (action === 'login') {
    return handleLogin(e);
  }

  if (action === 'logout') {
    return logoutUser();
  }

  return renderLoginPage('Invalid request');
}

// ============================================
// LOGIN HANDLER (Server-side)
// ============================================

function handleLogin(e) {
  const username = (e.parameter.username || '').trim();
  const password = e.parameter.password || '';
  const rememberMe = e.parameter.rememberMe === 'on';

  if (!username || !password) {
    return renderLoginPage('Please enter both username and password');
  }

  try {
    const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheetByName(CONFIG.SHEET_NAME);
    const data = sheet.getDataRange().getValues();

    // Skip header row, search for user
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const sheetUsername = (row[0] || '').toString().trim();
      const sheetPassword = (row[1] || '').toString();
      const role = (row[2] || 'User').toString();
      const fullName = (row[3] || sheetUsername).toString();

      if (sheetUsername.toLowerCase() === username.toLowerCase()) {
        const hashedInput = sha256(password);
        const isValid = (sheetPassword === password) || (sheetPassword === hashedInput);

        if (isValid) {
          // Auto-hash plain text passwords
          if (sheetPassword === password) {
            sheet.getRange(i + 1, 2).setValue(hashedInput);
          }

          // Create session token
          const sessionToken = createSession(username, role, fullName);

          // Calculate cookie expiry
          const maxAge = rememberMe ? (7 * 24 * 60 * 60) : (30 * 60); // 7 days or 30 min

          // Redirect to dashboard with session cookie
          const html = `
<!DOCTYPE html>
<html>
<head>
  <script>
    document.cookie = "session_token=${sessionToken}; path=/; max-age=${maxAge}; SameSite=Lax";
    window.location.href = "${ScriptApp.getService().getUrl()}?action=dashboard";
  </script>
</head>
<body>
  <p style="text-align:center;font-family:sans-serif;margin-top:50px;color:#6366f1;">
    <i class="fas fa-spinner fa-spin"></i> Logging in...
  </p>
</body>
</html>`;
          return HtmlService.createHtmlOutput(html)
            .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
        }

        return renderLoginPage('Invalid password');
      }
    }

    return renderLoginPage('User not found');

  } catch (error) {
    return renderLoginPage('System error: ' + error.message);
  }
}

// ============================================
// SESSION MANAGEMENT
// ============================================

function createSession(username, role, fullName) {
  const token = Utilities.getUuid();
  const expires = new Date(Date.now() + CONFIG.SESSION_TIMEOUT);

  const props = PropertiesService.getScriptProperties();
  const sessions = JSON.parse(props.getProperty('sessions') || '{}');

  sessions[token] = {
    username: username,
    role: role,
    fullName: fullName,
    expires: expires.getTime()
  };

  props.setProperty('sessions', JSON.stringify(sessions));
  return token;
}

function getSession(e) {
  // Try to get token from URL parameter first (for redirects), then cookie
  let token = e.parameter.token || '';

  // Also check cookies from request headers
  if (!token) {
    try {
      const headers = e.headers || {};
      const cookieHeader = headers['Cookie'] || headers['cookie'] || '';
      const match = cookieHeader.match(/session_token=([^;]+)/);
      if (match) token = match[1];
    } catch(err) {}
  }

  if (!token) return null;

  const props = PropertiesService.getScriptProperties();
  const sessions = JSON.parse(props.getProperty('sessions') || '{}');
  const session = sessions[token];

  if (!session) return null;

  if (Date.now() > session.expires) {
    delete sessions[token];
    props.setProperty('sessions', JSON.stringify(sessions));
    return null;
  }

  // Extend session on activity
  session.expires = Date.now() + CONFIG.SESSION_TIMEOUT;
  sessions[token] = session;
  props.setProperty('sessions', JSON.stringify(sessions));

  return { ...session, valid: true };
}

function logoutUser() {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <script>
    document.cookie = "session_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    window.location.href = "${ScriptApp.getService().getUrl()}";
  </script>
</head>
<body>
  <p style="text-align:center;font-family:sans-serif;margin-top:50px;">Logging out...</p>
</body>
</html>`;
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ============================================
// SHA-256 HASHING
// ============================================

function sha256(message) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, message);
  return digest.map(function(byte) {
    return (byte < 0 ? byte + 256 : byte).toString(16).padStart(2, '0');
  }).join('');
}

// ============================================
// LOGIN PAGE RENDERER
// ============================================

function renderLoginPage(errorMsg) {
  const errorHtml = errorMsg 
    ? `<div class="alert alert-error show"><i class="fas fa-circle-exclamation"></i><span>${errorMsg}</span></div>` 
    : '';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login - ${CONFIG.APP_NAME}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    :root {
      --primary: #6366f1;
      --primary-dark: #4f46e5;
      --primary-light: #818cf8;
      --secondary: #0ea5e9;
      --accent: #8b5cf6;
      --bg: #0f172a;
      --bg-card: rgba(30, 41, 59, 0.7);
      --bg-input: rgba(15, 23, 42, 0.6);
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --text-placeholder: #64748b;
      --border: rgba(148, 163, 184, 0.15);
      --error: #ef4444;
      --success: #22c55e;
      --shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
      --shadow-glow: 0 0 40px rgba(99, 102, 241, 0.15);
    }

    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: var(--bg);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      position: relative;
    }

    .bg-shapes {
      position: fixed;
      inset: 0;
      z-index: 0;
      overflow: hidden;
    }

    .shape {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      opacity: 0.4;
      animation: float 20s infinite ease-in-out;
    }

    .shape-1 {
      width: 500px; height: 500px;
      background: var(--primary);
      top: -10%; left: -10%;
      animation-delay: 0s;
    }

    .shape-2 {
      width: 400px; height: 400px;
      background: var(--secondary);
      bottom: -10%; right: -10%;
      animation-delay: -5s;
    }

    .shape-3 {
      width: 300px; height: 300px;
      background: var(--accent);
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      animation-delay: -10s;
    }

    @keyframes float {
      0%, 100% { transform: translate(0, 0) scale(1); }
      33% { transform: translate(30px, -30px) scale(1.1); }
      66% { transform: translate(-20px, 20px) scale(0.9); }
    }

    .grid-overlay {
      position: fixed;
      inset: 0;
      z-index: 1;
      background-image: 
        linear-gradient(rgba(99, 102, 241, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(99, 102, 241, 0.03) 1px, transparent 1px);
      background-size: 50px 50px;
      pointer-events: none;
    }

    .login-container {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 420px;
      padding: 0 20px;
    }

    .login-card {
      background: var(--bg-card);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 48px 40px;
      box-shadow: var(--shadow), var(--shadow-glow);
      animation: slideUp 0.6s ease-out;
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(30px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .logo {
      text-align: center;
      margin-bottom: 32px;
    }

    .logo-icon {
      width: 64px; height: 64px;
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      border-radius: 16px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;
      box-shadow: 0 8px 32px rgba(99, 102, 241, 0.3);
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { box-shadow: 0 8px 32px rgba(99, 102, 241, 0.3); }
      50% { box-shadow: 0 8px 32px rgba(99, 102, 241, 0.5); }
    }

    .logo-icon i {
      font-size: 28px;
      color: white;
    }

    .logo h1 {
      font-size: 24px;
      font-weight: 700;
      color: var(--text);
      letter-spacing: -0.5px;
    }

    .logo p {
      font-size: 14px;
      color: var(--text-muted);
      margin-top: 6px;
    }

    .form-group {
      margin-bottom: 20px;
      position: relative;
    }

    .form-label {
      display: block;
      font-size: 13px;
      font-weight: 500;
      color: var(--text-muted);
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .input-wrapper {
      position: relative;
    }

    .input-wrapper i {
      position: absolute;
      left: 16px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-placeholder);
      font-size: 16px;
      transition: color 0.3s;
      pointer-events: none;
    }

    .form-input {
      width: 100%;
      padding: 14px 16px 14px 48px;
      background: var(--bg-input);
      border: 1.5px solid var(--border);
      border-radius: 12px;
      color: var(--text);
      font-size: 15px;
      font-family: inherit;
      transition: all 0.3s ease;
      outline: none;
    }

    .form-input::placeholder {
      color: var(--text-placeholder);
    }

    .form-input:focus {
      border-color: var(--primary-light);
      box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
    }

    .form-input:focus ~ i {
      color: var(--primary-light);
    }

    .toggle-password {
      position: absolute;
      right: 16px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      color: var(--text-placeholder);
      cursor: pointer;
      font-size: 16px;
      padding: 4px;
      transition: color 0.3s;
    }

    .toggle-password:hover {
      color: var(--text-muted);
    }

    .form-options {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }

    .remember-me {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }

    .remember-me input {
      width: 18px;
      height: 18px;
      accent-color: var(--primary);
      cursor: pointer;
    }

    .remember-me span {
      font-size: 13px;
      color: var(--text-muted);
    }

    .forgot-link {
      font-size: 13px;
      color: var(--primary-light);
      text-decoration: none;
      font-weight: 500;
      transition: color 0.3s;
    }

    .forgot-link:hover {
      color: var(--primary);
      text-decoration: underline;
    }

    .btn-submit {
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      border: none;
      border-radius: 12px;
      color: white;
      font-size: 15px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      transition: all 0.3s ease;
      position: relative;
      overflow: hidden;
    }

    .btn-submit:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(99, 102, 241, 0.4);
    }

    .btn-submit:active {
      transform: translateY(0);
    }

    .spinner {
      display: none;
      width: 20px;
      height: 20px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .btn-submit.loading .btn-text { display: none; }
    .btn-submit.loading .spinner { display: block; }

    .alert {
      padding: 12px 16px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 500;
      margin-bottom: 20px;
      display: none;
      align-items: center;
      gap: 10px;
      animation: shake 0.5s ease;
    }

    .alert.show { display: flex; }

    .alert-error {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.2);
      color: var(--error);
    }

    .alert-success {
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.2);
      color: var(--success);
    }

    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-8px); }
      75% { transform: translateX(8px); }
    }

    .login-footer {
      text-align: center;
      margin-top: 24px;
      font-size: 12px;
      color: var(--text-placeholder);
    }

    @media (max-width: 480px) {
      .login-card {
        padding: 36px 24px;
        border-radius: 20px;
      }
      .logo h1 { font-size: 20px; }
    }
  </style>
</head>
<body>
  <div class="bg-shapes">
    <div class="shape shape-1"></div>
    <div class="shape shape-2"></div>
    <div class="shape shape-3"></div>
  </div>
  <div class="grid-overlay"></div>

  <div class="login-container">
    <div class="login-card">
      <div class="logo">
        <div class="logo-icon">
          <i class="fas fa-shield-halved"></i>
        </div>
        <h1>${CONFIG.APP_NAME}</h1>
        <p>Sign in to your account</p>
      </div>

      ${errorHtml}

      <form id="loginForm" method="POST" action="${ScriptApp.getService().getUrl()}">
        <input type="hidden" name="action" value="login">

        <div class="form-group">
          <label class="form-label">Username</label>
          <div class="input-wrapper">
            <input 
              type="text" 
              id="username" 
              name="username" 
              class="form-input" 
              placeholder="Enter your username"
              autocomplete="username"
              required
            >
            <i class="fas fa-user"></i>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Password</label>
          <div class="input-wrapper">
            <input 
              type="password" 
              id="password" 
              name="password" 
              class="form-input" 
              placeholder="Enter your password"
              autocomplete="current-password"
              required
            >
            <i class="fas fa-lock"></i>
            <button type="button" class="toggle-password" id="togglePassword">
              <i class="fas fa-eye"></i>
            </button>
          </div>
        </div>

        <div class="form-options">
          <label class="remember-me">
            <input type="checkbox" name="rememberMe" id="rememberMe">
            <span>Remember me</span>
          </label>
          <a href="#" class="forgot-link">Forgot password?</a>
        </div>

        <button type="submit" class="btn-submit" id="submitBtn">
          <span class="btn-text">Sign In</span>
          <div class="spinner"></div>
        </button>
      </form>

      <div class="login-footer">
        <p>Secured with Google Apps Script</p>
      </div>
    </div>
  </div>

  <script>
    // Toggle password visibility
    document.getElementById('togglePassword').addEventListener('click', function() {
      const input = document.getElementById('password');
      const icon = this.querySelector('i');
      if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
      } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
      }
    });

    // Show loading spinner on submit
    document.getElementById('loginForm').addEventListener('submit', function() {
      document.getElementById('submitBtn').classList.add('loading');
      document.getElementById('submitBtn').disabled = true;
    });
  </script>
</body>
</html>
  `;

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ============================================
// DASHBOARD RENDERER
// ============================================

function renderDashboard(session) {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard - ${CONFIG.APP_NAME}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    :root {
      --primary: #6366f1;
      --primary-dark: #4f46e5;
      --bg: #0f172a;
      --bg-card: rgba(30, 41, 59, 0.7);
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --border: rgba(148, 163, 184, 0.15);
      --success: #22c55e;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', sans-serif;
      background: var(--bg);
      min-height: 100vh;
      color: var(--text);
    }
    .navbar {
      background: var(--bg-card);
      backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--border);
      padding: 16px 32px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .navbar-brand {
      font-size: 20px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .navbar-brand i { color: var(--primary); }
    .user-info {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .user-avatar {
      width: 36px; height: 36px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 14px;
    }
    .user-details { text-align: right; }
    .user-name { font-weight: 600; font-size: 14px; }
    .user-role { font-size: 12px; color: var(--text-muted); }
    .btn-logout {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.2);
      color: #ef4444;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      font-family: inherit;
      font-weight: 500;
      transition: all 0.3s;
    }
    .btn-logout:hover { background: rgba(239, 68, 68, 0.2); }
    .main-content {
      padding: 40px 32px;
      max-width: 1200px;
      margin: 0 auto;
    }
    .welcome-card {
      background: var(--bg-card);
      backdrop-filter: blur(20px);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 40px;
      margin-bottom: 32px;
    }
    .welcome-card h1 {
      font-size: 28px;
      margin-bottom: 8px;
    }
    .welcome-card p {
      color: var(--text-muted);
      font-size: 16px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
    }
    .stat-card {
      background: var(--bg-card);
      backdrop-filter: blur(20px);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
    }
    .stat-card i {
      font-size: 24px;
      color: var(--primary);
      margin-bottom: 12px;
    }
    .stat-card h3 {
      font-size: 14px;
      color: var(--text-muted);
      margin-bottom: 8px;
    }
    .stat-card .value {
      font-size: 28px;
      font-weight: 700;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      background: rgba(34, 197, 94, 0.1);
      color: var(--success);
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
      margin-top: 12px;
    }
    @media (max-width: 600px) {
      .navbar { padding: 16px 20px; flex-wrap: wrap; gap: 10px; }
      .main-content { padding: 20px; }
      .welcome-card { padding: 24px; }
      .welcome-card h1 { font-size: 22px; }
    }
  </style>
</head>
<body>
  <nav class="navbar">
    <div class="navbar-brand">
      <i class="fas fa-shield-halved"></i>
      ${CONFIG.APP_NAME}
    </div>
    <div class="user-info">
      <div class="user-details">
        <div class="user-name">${session.fullName}</div>
        <div class="user-role">${session.role}</div>
      </div>
      <div class="user-avatar">${session.fullName.charAt(0).toUpperCase()}</div>
      <form method="POST" action="${ScriptApp.getService().getUrl()}" style="display:inline;">
        <input type="hidden" name="action" value="logout">
        <button type="submit" class="btn-logout">
          <i class="fas fa-sign-out-alt"></i> Logout
        </button>
      </form>
    </div>
  </nav>

  <main class="main-content">
    <div class="welcome-card">
      <h1>Welcome back, ${session.fullName}!</h1>
      <p>You have successfully logged in. This is your secure dashboard.</p>
      <span class="badge"><i class="fas fa-check-circle"></i> Authenticated</span>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <i class="fas fa-user-shield"></i>
        <h3>Account Status</h3>
        <div class="value" style="color: var(--success);">Active</div>
      </div>
      <div class="stat-card">
        <i class="fas fa-id-badge"></i>
        <h3>Role</h3>
        <div class="value">${session.role}</div>
      </div>
      <div class="stat-card">
        <i class="fas fa-clock"></i>
        <h3>Session</h3>
        <div class="value" style="font-size: 18px;">30 min timeout</div>
      </div>
    </div>
  </main>
</body>
</html>
  `;

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
