# 🔐 Modern Google Apps Script Login System

A sleek, secure, and fully functional login system built entirely on **Google Apps Script** with **Google Sheets** as the backend database. Features a modern dark glassmorphism UI, SHA-256 password hashing, session management, and a responsive dashboard.

---

## 🌐 Live Demo

**🔗 [Try it Live](https://script.google.com/macros/s/AKfycbwAoEeBFs8PYZZcYcZNB2HgA3WKstsnlU7q-Jp1L2nR-TDtyZtgiiGAt6Y12DRCQsTv1A/exec)**

> **Reference & Inspiration:** [Pashto Medium - Rashid Ahmad](https://www.pashtomedium.com/p/rashid-ahmad.html)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🎨 **Modern Dark UI** | Glassmorphism cards with animated gradient orbs and grid overlay |
| 📱 **Responsive Design** | Works flawlessly on mobile, tablet, and desktop |
| 🔒 **SHA-256 Hashing** | Passwords auto-hash on first login — no plain text stored |
| 🍪 **Session Management** | UUID-based tokens with 30-minute timeout & "Remember Me" support |
| 📊 **Google Sheets Backend** | User data stored and read directly from Google Sheets |
| ⚡ **Fast & Lightweight** | Pure vanilla JS — no external frameworks, minimal HTTP requests |
| 🔄 **Auto-Redirect** | Already logged-in users skip the login page |
| 👁️ **Password Toggle** | Show/hide password with Font Awesome eye icon |
| 🚪 **Secure Logout** | Clears session cookies and server-side tokens |

---

## 🖼️ Screenshots

### Login Page
- Animated floating gradient orbs
- Glassmorphism login card
- Real-time error alerts with shake animation
- Loading spinner on submit

### Dashboard
- Personalized welcome with user's full name
- Role-based display
- Account status indicators
- One-click logout

---

## 🛠️ Tech Stack

- **Backend:** Google Apps Script (JavaScript)
- **Database:** Google Sheets
- **Frontend:** HTML5, CSS3 (Custom Properties, Animations, Backdrop Filter)
- **Icons:** Font Awesome 6.4.0
- **Fonts:** Google Fonts (Inter)
- **Security:** SHA-256 (Utilities.computeDigest), UUID session tokens

---

## 📋 Prerequisites

- A Google Account
- A Google Sheet with user data
- Basic familiarity with Google Apps Script

---

## 🚀 Setup Guide

### Step 1: Create Your User Database (Google Sheet)

1. Go to [sheets.new](https://sheets.new) and create a new spreadsheet.
2. In **Sheet1**, add these exact headers in **Row 1**:

| A | B | C | D |
|---|---|---|---|
| **Username** | **Password** | **Role** | **Full Name** |

3. Add your users starting from **Row 2**:

| Username | Password | Role | Full Name |
|----------|----------|------|-----------|
| `admin` | `admin123` | `Admin` | `Admin User` |
| `john_doe` | `johnpass` | `User` | `John Doe` |
| `jane_smith` | `janepass` | `Editor` | `Jane Smith` |

> 💡 **Tip:** Passwords can be plain text — they are **automatically hashed to SHA-256** on the first successful login.

4. **Copy your Spreadsheet ID** from the URL:
   ```
   https://docs.google.com/spreadsheets/d/【THIS_IS_YOUR_ID】/edit
   ```

---

### Step 2: Create the Google Apps Script Project

1. Go to [script.google.com](https://script.google.com).
2. Click **"New Project"**.
3. Delete the default `myFunction()` code.
4. Copy the entire code from **`google_apps_script_login_FIXED.gs`** (or `Code.gs`).
5. Find the `CONFIG` object at the top and replace the `SHEET_ID`:
   ```javascript
   const CONFIG = {
     SHEET_ID: 'YOUR_SPREADSHEET_ID_HERE',  // ← Replace this!
     SHEET_NAME: 'Sheet1',
     SESSION_TIMEOUT: 30 * 60 * 1000,
     APP_NAME: 'Secure Portal'
   };
   ```
6. Press **Ctrl + S** to save.

---

### Step 3: Deploy as a Web App

1. Click ▶️ **Deploy** → **New deployment**.
2. Click the **gear icon ⚙️** next to "Type" and select **Web app**.
3. Configure:
   - **Description:** `Login System v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` (or `Anyone within your domain` for organization use)
4. Click **Deploy**.
5. **Authorize the script** — click through the permission screens (this is your own code, so it's safe).
6. **Copy the Web App URL** — this is your live login page!

---

### Step 4: Test Your Login

1. Open the **Web App URL** in a new browser tab.
2. Enter a **username** and **password** from your Google Sheet.
3. Click **Sign In**.
4. ✅ You should be redirected to the **Dashboard**!

---

## 📁 File Structure

```
📦 google-apps-script-login/
├── 📄 google_apps_script_login_FIXED.gs   # Main Apps Script code
├── 📄 README.md                              # This file
└── 📄 LICENSE                                # MIT License (optional)
```

---

## 🔐 Security Notes

| Aspect | Implementation |
|--------|----------------|
| **Password Storage** | SHA-256 hash (auto-hashes plain text on first login) |
| **Session Tokens** | UUID v4 generated via `Utilities.getUuid()` |
| **Session Timeout** | 30 minutes (auto-extends on activity) |
| **Cookie Security** | `SameSite=Lax`, path-scoped, max-age controlled |
| **Logout** | Clears both client cookie and server-side session |

> ⚠️ **Important:** Session data is stored in `ScriptProperties`, which persists across executions but is **cleared if the script project is deleted**. For production use with high traffic, consider using `CacheService` or a dedicated "Sessions" sheet.

---

## 🎨 Customization

### Change the App Name
```javascript
const CONFIG = {
  APP_NAME: 'My Awesome App',  // Default: 'Secure Portal'
  // ...
};
```

### Change Colors
Edit the CSS `:root` variables in the `renderLoginPage()` function:
```css
:root {
  --primary: #6366f1;        /* Indigo */
  --secondary: #0ea5e9;      /* Sky Blue */
  --accent: #8b5cf6;         /* Violet */
  --bg: #0f172a;             /* Dark Slate */
}
```

### Change Session Timeout
```javascript
const CONFIG = {
  SESSION_TIMEOUT: 60 * 60 * 1000,  // 60 minutes
  // ...
};
```

### Add More User Fields
Simply add columns to your Google Sheet (e.g., `Email`, `Department`, `Avatar`) and reference them in the `handleLogin()` function:
```javascript
const email = row[4] || '';
const department = row[5] || '';
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| **"Network error" on login** | Make sure you're using the **fixed version** with standard HTML form POST (not `fetch()`). Redeploy if needed. |
| **"User not found"** | Check that the username in the Sheet matches exactly (case-insensitive). Ensure headers are in Row 1. |
| **"Invalid password"** | The password may already be hashed. Reset it to plain text in the Sheet and try again. |
| **Session expires too fast** | Increase `SESSION_TIMEOUT` in the `CONFIG` object. |
| **Dashboard shows login page** | Session token may have expired. Clear cookies and log in again. |
| **Script authorization fails** | Make sure you're signed into the correct Google account that owns the Sheet. |

---

## 📜 License

This project is open-source and available under the **MIT License**. Feel free to use, modify, and distribute it.

---

## 🙏 Credits

- **Built with:** [Google Apps Script](https://developers.google.com/apps-script)
- **Inspired by:** [Pashto Medium - Rashid Ahmad](https://www.pashtomedium.com/p/rashid-ahmad.html)
- **Icons:** [Font Awesome](https://fontawesome.com/)
- **Fonts:** [Google Fonts - Inter](https://fonts.google.com/specimen/Inter)

---

## 🤝 Contributing

Contributions are welcome! If you find a bug or want to add a feature:

1. Fork the repository
2. Create a new branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📬 Contact

For questions, suggestions, or issues, feel free to open an issue on GitHub or reach out through the reference link.

---

<p align="center">
  <b>⭐ Star this repo if you found it helpful!</b>
</p>
