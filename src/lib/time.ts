const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;

/** "4 min ago", "3 hours ago", "yesterday", "2 weeks ago", "5 months ago". */
export const ago = (date: Date) => {
  const mins = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (mins < 1) {
    return "just now";
  }
  if (mins < 60) {
    return `${mins} min ago`;
  }
  const hours = Math.round(mins / 60);
  if (hours < 24) {
    return plural(hours, "hour");
  }
  const days = Math.round(hours / 24);
  if (days === 1) {
    return "yesterday";
  }
  if (days < 14) {
    return plural(days, "day");
  }
  if (days < 60) {
    return plural(Math.round(days / 7), "week");
  }
  if (days < 365) {
    return plural(Math.round(days / 30), "month");
  }
  return plural(Math.round(days / 365), "year");
};
