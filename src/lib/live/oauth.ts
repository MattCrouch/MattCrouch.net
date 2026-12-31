import type { Redis } from "@upstash/redis";
import { logFailure } from "./cache.ts";

type TokenResponse = Partial<Record<"access_token" | "refresh_token" | "expires_in" | "expires_at", unknown>>;

export interface OAuthService {
  name: string;
  tile: string;
  tokenUrl: string;
  refreshRequest: (refreshToken: string) => { headers?: HeadersInit; body: URLSearchParams } | null;
  expiryToStore: (token: TokenResponse) => number | null;
  msPerExpiryUnit: number;
  alwaysRotates: boolean;
  setupHint: string;
}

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
  if (access && expires && expires * service.msPerExpiryUnit > Date.now() + 60_000) {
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
  const expiry = service.expiryToStore(token);
  const newRefresh = typeof token.refresh_token === "string" ? token.refresh_token : service.alwaysRotates ? null : refresh;
  // Don't overwrite the stored refresh token with an unexpected response.
  if (typeof token.access_token !== "string" || expiry === null || !newRefresh) {
    logFailure(service.tile, "token refresh returned no usable tokens");
    return null;
  }

  await store.mset({ [keys.access]: token.access_token, [keys.expires]: expiry, [keys.refresh]: newRefresh });
  return token.access_token;
};
