const TOKEN_KEY = "swayam_token";
const REFRESH_TOKEN_KEY = "swayam_refresh_token";
const USER_KEY = "user";
const UNLOAD_TS_KEY = "swayam_admin_unload_ts";
const RELOAD_GRACE_MS = 15_000;
const AUTH_CHANNEL_NAME = "swayam_admin_auth_channel";

let guardInitialized = false;

function getSessionStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function getLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Removes any legacy admin auth entries left in localStorage from earlier builds
 * so sessions never persist across browser restarts.
 */
export function purgeLegacyLocalStorageSession(): void {
  const local = getLocalStorage();
  if (!local) return;
  try {
    local.removeItem(TOKEN_KEY);
    local.removeItem(REFRESH_TOKEN_KEY);
    local.removeItem(USER_KEY);
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function clearAdminSession(options?: { broadcast?: boolean }): void {
  const session = getSessionStorage();
  if (session) {
    try {
      session.removeItem(TOKEN_KEY);
      session.removeItem(REFRESH_TOKEN_KEY);
      session.removeItem(USER_KEY);
      session.removeItem(UNLOAD_TS_KEY);
    } catch {
      // Ignore storage access errors
    }
  }

  purgeLegacyLocalStorageSession();

  if (options?.broadcast && typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
      channel.postMessage({ type: "LOGOUT" });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}

/**
 * Ensures admin auth lives strictly for the open browser tab session.
 * Cleans up legacy localStorage tokens and invalidates restored tab sessions
 * if the browser was closed (e.g. Chrome "Continue where you left off").
 */
export function initializeAdminSessionGuard(): void {
  if (guardInitialized || typeof window === "undefined") return;
  guardInitialized = true;

  purgeLegacyLocalStorageSession();

  const session = getSessionStorage();
  if (session) {
    try {
      const unloadTsRaw = session.getItem(UNLOAD_TS_KEY);
      session.removeItem(UNLOAD_TS_KEY);

      if (unloadTsRaw) {
        const elapsed = Date.now() - Number(unloadTsRaw);
        const navEntries =
          typeof performance !== "undefined" && typeof performance.getEntriesByType === "function"
            ? (performance.getEntriesByType("navigation") as PerformanceNavigationTiming[])
            : [];
        const isReload = navEntries[0]?.type === "reload";

        if (!isReload || Number.isNaN(elapsed) || elapsed < 0 || elapsed > RELOAD_GRACE_MS) {
          clearAdminSession({ broadcast: false });
        }
      }
    } catch {
      // Ignore navigation timing / sessionStorage errors
    }
  }

  window.addEventListener("pagehide", () => {
    const activeSession = getSessionStorage();
    if (!activeSession) return;
    try {
      if (activeSession.getItem(TOKEN_KEY) || activeSession.getItem(REFRESH_TOKEN_KEY)) {
        activeSession.setItem(UNLOAD_TS_KEY, String(Date.now()));
      }
    } catch {
      // Ignore storage write errors during teardown
    }
  });
}

initializeAdminSessionGuard();

export function getAdminToken(): string | null {
  const session = getSessionStorage();
  if (!session) return null;
  try {
    return session.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getAdminRefreshToken(): string | null {
  const session = getSessionStorage();
  if (!session) return null;
  try {
    return session.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getAdminStoredUser<T = any>(): T | null {
  const session = getSessionStorage();
  if (!session) return null;
  try {
    const raw = session.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (e) {
    console.error("[Admin Auth] Failed to parse initial cached user:", e);
    return null;
  }
}

export function setAdminStoredUser(user: any): void {
  const session = getSessionStorage();
  if (!session || !user) return;
  try {
    session.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage write errors
  }
}

export function saveAdminSession(params: {
  accessToken?: string;
  refreshToken?: string;
  user?: any;
}): void {
  const session = getSessionStorage();
  purgeLegacyLocalStorageSession();
  if (!session) return;

  try {
    if (params.accessToken) {
      session.setItem(TOKEN_KEY, params.accessToken);
    }
    if (params.refreshToken) {
      session.setItem(REFRESH_TOKEN_KEY, params.refreshToken);
    }
    if (params.user) {
      session.setItem(USER_KEY, JSON.stringify(params.user));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function subscribeAdminSessionLogout(onLogout: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") {
    return () => {};
  }

  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event?.data?.type === "LOGOUT") {
        clearAdminSession({ broadcast: false });
        onLogout();
      }
    };
  } catch {
    return () => {};
  }

  return () => {
    try {
      channel?.close();
    } catch {
      // Ignore close errors
    }
  };
}
