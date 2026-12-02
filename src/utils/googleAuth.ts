import type { UserProfile } from '../types/game';

const CLIENT_ID_STORAGE_KEY = 'detective_ai_google_client_id';
const OAUTH_STATE_KEY = 'detective_ai_oauth_state';

interface GoogleUserInfo {
  sub?: string;
  name?: string;
  email?: string;
  picture?: string;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'DT';
}

export function getGoogleClientId(): string {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  if (envId) return envId;
  return (localStorage.getItem(CLIENT_ID_STORAGE_KEY) || '').trim();
}

export function isEnvGoogleClientId(): boolean {
  return Boolean((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim());
}

export function saveGoogleClientId(clientId: string): void {
  localStorage.setItem(CLIENT_ID_STORAGE_KEY, clientId.trim());
}

export function clearGoogleClientId(): void {
  localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
}

export function isValidGoogleClientId(clientId: string): boolean {
  return /^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId.trim());
}

export async function fetchGoogleProfile(accessToken: string): Promise<UserProfile> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error('ไม่สามารถดึงข้อมูลโปรไฟล์จาก Google ได้');
  }

  const data = (await res.json()) as GoogleUserInfo;
  const name = data.name || data.email || 'นักสืบ Google';

  return {
    id: data.sub,
    name,
    email: data.email || '',
    picture: data.picture,
    initials: getInitials(name),
    isGoogleAuth: true,
    accessToken,
  };
}

/**
 * Initiates Google OAuth 2.0 via Redirect flow (works reliably on all browsers & mobile, no popup blocker).
 */
export function startGoogleRedirectLogin(clientId: string): void {
  const state = Math.random().toString(36).substring(2) + Date.now().toString(36);
  sessionStorage.setItem(OAUTH_STATE_KEY, state);

  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: clientId.trim(),
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: 'openid email profile',
    include_granted_scopes: 'true',
    prompt: 'select_account',
    state,
  });

  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

/**
 * Checks if the URL hash contains a Google OAuth2 callback (#access_token=...) and fetches the user profile.
 */
export async function handleGoogleRedirectCallback(): Promise<{
  user: UserProfile | null;
  error: string | null;
}> {
  const hash = window.location.hash;
  if (!hash || (!hash.includes('access_token=') && !hash.includes('error='))) {
    return { user: null, error: null };
  }

  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const error = params.get('error');
  const accessToken = params.get('access_token');
  const returnedState = params.get('state');
  const savedState = sessionStorage.getItem(OAUTH_STATE_KEY);

  // Clean hash from URL immediately
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  sessionStorage.removeItem(OAUTH_STATE_KEY);

  if (error) {
    return {
      user: null,
      error:
        error === 'access_denied'
          ? 'คุณยกเลิกการเข้าสู่ระบบด้วย Google'
          : `Google OAuth Error: ${error}`,
    };
  }

  if (savedState && returnedState && savedState !== returnedState) {
    return { user: null, error: 'การตรวจสอบความปลอดภัย OAuth State ไม่ตรงกัน' };
  }

  if (!accessToken) {
    return { user: null, error: null };
  }

  try {
    const user = await fetchGoogleProfile(accessToken);
    return { user, error: null };
  } catch (err) {
    return {
      user: null,
      error: err instanceof Error ? err.message : 'ดึงข้อมูลจาก Google ไม่สำเร็จ',
    };
  }
}

export function revokeGoogleSession(accessToken?: string): void {
  try {
    window.google?.accounts?.id?.disableAutoSelect?.();
    if (accessToken && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(accessToken, () => {});
    }
  } catch {
    // Ignore revoke errors on client
  }
}
