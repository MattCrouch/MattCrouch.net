/** One-line bio, for machine-readable summaries (schema.org data, /llms.txt). */
export const BIO =
  "A product-minded senior front end engineer in Poole, UK, building for the web and writing about it since 2009.";

/** Accounts elsewhere, used by the footer, hero, live tiles and their fallbacks. */
export const GITHUB_USER = "MattCrouch";
export const BLUESKY_HANDLE = "mattcrouch.net";
/** As Mastodon writes it, for fediverse:creator. */
export const MASTODON_HANDLE = "@mattcrouch@mastodon.social";
export const LASTFM_USER = "stupler";
export const STRAVA_ATHLETE_ID = "28765108";

export const PROFILES = {
  linkedin: "https://uk.linkedin.com/in/mattcrouchuk",
  github: `https://github.com/${GITHUB_USER}`,
  bluesky: `https://bsky.app/profile/${BLUESKY_HANDLE}`,
  mastodon: "https://mastodon.social/@mattcrouch",
  lastfm: `https://www.last.fm/user/${LASTFM_USER}`,
  strava: `https://www.strava.com/athletes/${STRAVA_ATHLETE_ID}`,
} as const;

/**
 * The highlighter colours, as named in src/styles/tokens.css (--lemon, --sky, ...).
 * Lists and tags cycle through them in this order; changing it recolours every tag.
 */
export const HIGHLIGHTS = ["lemon", "sky", "mint", "peach", "lilac", "pink"] as const;
export type Highlight = (typeof HIGHLIGHTS)[number];
