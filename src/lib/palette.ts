/**
 * Colours for places that can't use CSS variables (share cards, theme-color tags), read from
 * tokens.css so there's one copy. A token that goes missing or stops being a hex value fails the build.
 */
import tokens from "../styles/tokens.css?raw";

const [light, dark] = tokens.split("@media (prefers-color-scheme: dark)");

const colour = (theme: string, name: string) => {
  const value = new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, "i").exec(theme)?.[1];
  if (!value) {
    throw new Error(`No hex value for --${name} in tokens.css`);
  }
  return value;
};

/** The light theme's colours, for the share cards. */
export const COLOURS = {
  pink: colour(light, "pink"),
  ink: colour(light, "ink"),
  lemon: colour(light, "lemon"),
  sky: colour(light, "sky"),
};

/** The browser's own chrome matches the hero, which is pink in light mode. */
export const THEME_COLOURS = { light: colour(light, "pink"), dark: colour(dark, "hero") };
