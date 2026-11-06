import type { AstroGlobal } from "astro";

/** How long upstream APIs get before a live tile gives up and shows its fallback. */
export const TIMEOUT_MS = 4000;

/**
 * Edge caching for a live tile (server island). A tile with data is cached for `fresh`
 * seconds and served stale for up to `stale` more while it refreshes. A fallback (the API
 * failed or timed out) is only cached briefly, so the tile recovers soon after the API does.
 */
export const cacheTile = (astro: AstroGlobal, ok: boolean, { fresh, stale }: { fresh: number; stale: number }) => {
  astro.response.headers.set(
    "Cache-Control",
    ok ? `public, s-maxage=${fresh}, stale-while-revalidate=${stale}` : "public, s-maxage=30",
  );
};
