import type { Redis } from "@upstash/redis";
import { logFailure } from "./cache.ts";

/** What a token endpoint sends back, as far as these tiles care. */
type TokenResponse = Partial<Record<"access_token" | "refresh_token" | "expires_in" | "expires_at", unknown>>;

export interface OAuthService {
  /** Prefix of its keys in Redis. */
  name: string;
  /** The tile it feeds, for the logs. */
  tile: string;
  tokenUrl: string;
  /** Headers and body for a refresh, or null when the client credentials aren't set. */
  refreshRequest: (refreshToken: string) => { headers?: HeadersInit; body: URLSearchParams } | null;
  /** When a new token expires, in the unit this service stores, or null if the response doesn't say. */
  expiry: (token: TokenResponse) => number | null;
  /** Milliseconds in that unit. */
  expiryUnit: number;
  /** Whether every refresh sends a new refresh token. If not, the old one is kept when none arrives. */
  alwaysRotates: boolean;
  /** What to do when there's nothing to refresh with. */
  setupHint: string;
}

/** The access token in Redis, refreshed (and stored again) when it's about to run out. */
export const getAccessToken = async (service: OAuthService, store: Redis, signal: AbortSignal): Promise<string | null> => {
  const keys = {
    access: `${service.name}:access_token`,
    expires: `${service.name}:expires_at`,
    refresh: `${service.name}:refresh_token`,
  };
  const [access, expires, refresh] = await store.mget<[string | null, number | null, string | null]>(
    keys.access,
    keys.expires,
    keys.refresh,
  );
  if (access && expires && expires * service.expiryUnit > Date.now() + 60_000) {
    return access;
  }
  const request = refresh ? service.refreshRequest(refresh) : null;
  if (!request) {
    logFailure(service.tile, `no refresh token or client credentials; ${service.setupHint}`);
    return null;
  }

  const response = await fetch(service.tokenUrl, { method: "POST", signal, ...request });
  if (!response.ok) {
    // 400 can mean the refresh token was revoked.
    logFailure(service.tile, `token refresh failed: ${response.status}`);
    return null;
  }
  const token: TokenResponse = await response.json();
  const expiry = service.expiry(token);
  const newRefresh = typeof token.refresh_token === "string" ? token.refresh_token : service.alwaysRotates ? null : refresh;
  // Don't overwrite the stored refresh token with an unexpected response.
  if (typeof token.access_token !== "string" || expiry === null || !newRefresh) {
    logFailure(service.tile, "token refresh returned no usable tokens");
    return null;
  }

  await store.mset({ [keys.access]: token.access_token, [keys.expires]: expiry, [keys.refresh]: newRefresh });
  return token.access_token;
};
