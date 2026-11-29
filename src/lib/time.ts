const rtf = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });

/** "4 min ago", "3 hours ago", "yesterday", "2 weeks ago", "last month". */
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
    return rtf.format(-hours, "hour");
  }
  const days = Math.round(hours / 24);
  if (days < 14) {
    return rtf.format(-days, "day");
  }
  if (days < 60) {
    return rtf.format(-Math.round(days / 7), "week");
  }
  if (days < 365) {
    return rtf.format(-Math.round(days / 30), "month");
  }
  return rtf.format(-Math.round(days / 365), "year");
};
