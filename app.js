
/* TMB - Direct Supabase API connection */

const SUPABASE_URL = "https://zskkdszxpzjegiisafvf.supabase.co";
const SUPABASE_KEY = " sb_publishable_P04xTy7X7Uk63T6cv4qPEg_B7UQLeas";

const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");
const authMessage = document.getElementById("auth-message");
const dashboardMessage = document.getElementById("dashboard-message");

let currentUser = null;
let accessToken = null;

function showMessage(element, message, type = "error") {
  element.textContent = message;
  element.className = `message show ${type}`;
}

function clearMessage(element) {
  element.textContent = "";
  element.className = "message";
}

function showLogin() {
  loginForm.hidden = false;
  registerForm.hidden = true;
  loginTab.classList.add("active");
  registerTab.classList.remove("active");
  clearMessage(authMessage);
}

function showRegister() {
  loginForm.hidden = true;
  registerForm.hidden = false;
  loginTab.classList.remove("active");
  registerTab.classList.add("active");
  clearMessage(authMessage);
}

function showDashboard(profile) {
  authSection.hidden = true;
  dashboardSection.hidden = false;

  document.getElementById("welcome-heading").textContent =
    `Welcome, ${profile.full_name || currentUser.email}`;

  document.getElementById("account-description").textContent =
    profile.role === "professional"
      ? "Manage your professional marketplace account."
      : "Find services and connect with professionals.";
}

function showAuthentication() {
  authSection.hidden = false;
  dashboardSection.hidden = true;
  showLogin();
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: {
      "apikey": SUPABASE_KEY,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.msg || result.message || result.error_description ||
      result.error || "Supabase request failed."
    );
  }

  return result;
}

async function getProfile(user) {
  const result = await apiRequest(
    `/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,full_name,phone,role`,
    {
      headers: {
        "Authorization": `Bearer ${accessToken}`
      }
    }
  );

  if (!result || !result.length) {
    throw new Error("Your account exists, but its profile is not available. Contact support.");
  }

  return result[0];
}

async function login(event) {
  event.preventDefault();
  clearMessage(authMessage);

  const button = loginForm.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Please wait...";

  try {
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const result = await apiRequest("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });

    currentUser = result.user;
    accessToken = result.access_token;

    const profile = await getProfile(currentUser);
    showDashboard(profile);
  } catch (error) {
    showMessage(authMessage, error.message);
  } finally {
    button.disabled = false;
    button.textContent = "Log in";
  }
}

async function register(event) {
  event.preventDefault();
  clearMessage(authMessage);

  const button = registerForm.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Please wait...";

  try {
    const fullName = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const phone = document.getElementById("register-phone").value.trim();
    const role = document.getElementById("register-role").value;
    const password = document.getElementById("register-password").value;

    const result = await apiRequest("/auth/v1/signup", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
        data: {
          full_name: fullName,
          phone,
          role
        }
      })
    });

    if (result.access_token && result.user) {
      currentUser = result.user;
      accessToken = result.access_token;

      const profile = await getProfile(currentUser);
      showDashboard(profile);
    } else {
      showMessage(
        authMessage,
        "Account created. Check your email to confirm your address, then log in.",
        "success"
      );
      registerForm.reset();
    }
  } catch (error) {
    showMessage(authMessage, error.message);
  } finally {
    button.disabled = false;
    button.textContent = "Create account";
  }
}

async function logout() {
  try {
    if (accessToken) {
      await apiRequest("/auth/v1/logout", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      });
    }
  } catch (error) {
    console.error("Logout error:", error);
  }

  currentUser = null;
  accessToken = null;
  showAuthentication();
}

loginTab.addEventListener("click", showLogin);
registerTab.addEventListener("click", showRegister);
loginForm.addEventListener("submit", login);
registerForm.addEventListener("submit", register);

document.getElementById("logout-button").addEventListener("click", logout);

document.getElementById("find-services-button").addEventListener("click", () => {
  showMessage(
    dashboardMessage,
    "Professional search is the next marketplace feature to build.",
    "success"
  );
});

document.getElementById("request-quote-button").addEventListener("click", () => {
  showMessage(
    dashboardMessage,
    "Quotation requests are the next marketplace feature to build.",
    "success"
  );
});

async function startTMB() {
  if (
    !SUPABASE_URL.startsWith("https://") ||
    SUPABASE_URL.includes("PASTE_") ||
    SUPABASE_KEY.includes("PASTE_")
  ) {
    showAuthentication();
    showMessage(authMessage, "Add your Supabase URL and Publishable key at the top of app.js.");
    return;
  }

  try {
    await apiRequest("/auth/v1/health");
    showAuthentication();
    showMessage(authMessage, "Supabase connection successful. You can now log in or create an account.", "success");
  } catch (error) {
    showAuthentication();
    showMessage(authMessage, "Connection failed: " + error.message);
  }
}

startTMB();
