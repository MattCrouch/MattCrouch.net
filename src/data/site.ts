/** One-line bio, for machine-readable summaries (schema.org data, /llms.txt). */
export const BIO =
  "A senior front end engineer in Poole, UK, building for the web and writing about it since 2009.";

/** Accounts elsewhere, used by the footer, hero, live tiles and their fallbacks. */
export const GITHUB_USER = "MattCrouch";
export const BLUESKY_HANDLE = "mattcrouch.net";
/** As Mastodon writes it, for fediverse:creator. */
export const MASTODON_HANDLE = "@mattcrouch@mastodon.social";
export const LASTFM_USER = "stupler";
export const STRAVA_ATHLETE_ID = "28765108";

export const PROFILES = {
  linkedin: { name: "LinkedIn", href: "https://uk.linkedin.com/in/mattcrouchuk" },
  github: { name: "GitHub", href: `https://github.com/${GITHUB_USER}` },
  bluesky: { name: "Bluesky", href: `https://bsky.app/profile/${BLUESKY_HANDLE}` },
  mastodon: { name: "Mastodon", href: "https://mastodon.social/@mattcrouch" },
  lastfm: { name: "Last.fm", href: `https://www.last.fm/user/${LASTFM_USER}` },
  strava: { name: "Strava", href: `https://www.strava.com/athletes/${STRAVA_ATHLETE_ID}` },
} as const;

/** Every profile's address, for rel="me" links and schema.org sameAs. */
export const PROFILE_URLS = Object.values(PROFILES).map(({ href }) => href);

/**
 * The highlighter colours, as named in src/styles/tokens.css (--lemon, --sky, ...).
 * Lists and tags cycle through them in this order; changing it recolours every tag.
 */
export const HIGHLIGHTS = ["lemon", "sky", "mint", "peach", "lilac", "pink"] as const;
export type Highlight = (typeof HIGHLIGHTS)[number];
