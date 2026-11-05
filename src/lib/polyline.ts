/** Decode a Google encoded polyline (as used by Strava) into [lat, lng] pairs. */
export const decodePolyline = (encoded: string): [number, number][] => {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  const next = () => {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };

  while (index < encoded.length) {
    lat += next();
    lng += next();
    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
};

/**
 * Turn an encoded polyline into SVG path data that fits a width×height box,
 * keeping the route's proportions (longitude is scaled by latitude so it isn't squashed).
 */
export const polylineToPath = (encoded: string, width: number, height: number, padding = 6) => {
  const points = decodePolyline(encoded);
  if (points.length < 2) return null;

  const midLat = (points.reduce((sum, [lat]) => sum + lat, 0) / points.length) * (Math.PI / 180);
  const xy = points.map(([lat, lng]) => [lng * Math.cos(midLat), -lat] as const);

  const xs = xy.map(([x]) => x);
  const ys = xy.map(([, y]) => y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((width - padding * 2) / (maxX - minX || 1), (height - padding * 2) / (maxY - minY || 1));
  const offsetX = (width - (maxX - minX) * scale) / 2;
  const offsetY = (height - (maxY - minY) * scale) / 2;

  return xy
    .map(([x, y], i) => `${i ? "L" : "M"}${((x - minX) * scale + offsetX).toFixed(1)} ${((y - minY) * scale + offsetY).toFixed(1)}`)
    .join(" ");
};
