/** For share cards and theme-color tags, which can't use CSS variables. */
import tokens from "../styles/tokens.css?raw";

const [light, dark] = tokens.split("@media (prefers-color-scheme: dark)");

const colour = (theme: string, name: string) => {
  const value = new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, "i").exec(theme)?.[1];
  if (!value) {
    throw new Error(`No hex value for --${name} in tokens.css`);
  }
  return value;
};

export const COLOURS = {
  pink: colour(light, "pink"),
  ink: colour(light, "ink"),
  lemon: colour(light, "lemon"),
  sky: colour(light, "sky"),
};

// In light mode --hero is var(--pink), so there's no hex value to read.
export const THEME_COLOURS = { light: colour(light, "pink"), dark: colour(dark, "hero") };
