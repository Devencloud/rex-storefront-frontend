const ACCESS_KEY = 'rex_access_token';
const REFRESH_KEY = 'rex_refresh_token';

export function saveTokens({ accessToken, refreshToken }) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function isLoggedIn() {
  return Boolean(getRefreshToken());
}

function decodePayload(token) {
  try {
    const part = token.split('.')[1];
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Reads email and role from the access token (display only, never trusted for security)
export function getUser() {
  const token = getAccessToken();
  if (!token) return null;
  const payload = decodePayload(token);
  if (!payload) return null;
  return { email: payload.email, role: payload.role };
}