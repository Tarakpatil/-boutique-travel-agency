type TokenListener = (token: string | null) => void;
type LogoutListener = () => void;

let accessToken: string | null = null;
const tokenListeners = new Set<TokenListener>();
const logoutListeners = new Set<LogoutListener>();
const LOGOUT_KEY = 'wt.logout.broadcast';

let channel: BroadcastChannel | null = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    const authChannel = new BroadcastChannel('wayfarer-auth');
    authChannel.onmessage = (event: MessageEvent<{ type: string }>) => {
      if (event.data?.type === 'logout') handleRemoteLogout();
    };
    channel = authChannel;
  }
} catch {
  channel = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === LOGOUT_KEY) handleRemoteLogout();
  });
}

function handleRemoteLogout(): void {
  accessToken = null;
  tokenListeners.forEach((listener) => listener(null));
  logoutListeners.forEach((listener) => listener());
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
  tokenListeners.forEach((listener) => listener(token));
}

export function subscribeToToken(listener: TokenListener): () => void {
  tokenListeners.add(listener);
  return () => tokenListeners.delete(listener);
}

export function subscribeToLogout(listener: LogoutListener): () => void {
  logoutListeners.add(listener);
  return () => logoutListeners.delete(listener);
}

/** Clears the in-memory token in every open tab. Does not call the API. */
export function broadcastLogout(): void {
  channel?.postMessage({ type: 'logout' });
  try {
    localStorage.setItem(LOGOUT_KEY, String(Date.now()));
  } catch {
    // localStorage can be unavailable in private mode; BroadcastChannel is best-effort too.
  }
  handleRemoteLogout();
}

export function clearSession(): void {
  broadcastLogout();
}

export function isAuthenticated(): boolean {
  return accessToken !== null;
}
