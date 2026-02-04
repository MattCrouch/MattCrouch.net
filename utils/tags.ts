export const normalizeTag = (tag: string) => tag.trim().toLowerCase();

export const slugifyTag = (tag: string) =>
  tag
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
