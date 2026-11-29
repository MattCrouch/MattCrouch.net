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

export type Point = readonly [number, number];

export interface Route {
  /** SVG path data. */
  d: string;
  start: Point;
  finish: Point;
}

/** Distance from p to the line segment a–b. */
const distanceToSegment = ([px, py]: Point, [ax, ay]: Point, [bx, by]: Point) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

/**
 * Ramer–Douglas–Peucker: drop every point that sits within `tolerance` of the line
 * between the points either side of it, so only the corners that shape the route survive.
 */
const simplify = (points: Point[], tolerance: number): Point[] => {
  if (points.length < 3) {
    return points;
  }
  const first = points[0];
  const last = points.at(-1)!;
  let furthest = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = distanceToSegment(points[i], first, last);
    if (distance > furthest) [furthest, index] = [distance, i];
  }
  if (furthest <= tolerance) {
    return [first, last];
  }
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
};

/**
 * SVG path data through the points with every corner rounded off: each point becomes
 * the control point of a curve between the midpoints of its two segments. The curve
 * stays inside the original corner, so it never loops or overshoots.
 */
const smoothPath = (points: Point[]) => {
  const f = (n: number) => n.toFixed(1);
  const mid = (a: Point, b: Point) => `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`;
  const [first, ...rest] = points;
  if (rest.length < 2) {
    return points.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join(" ");
  }

  const last = rest.at(-1)!;
  let d = `M${f(first[0])} ${f(first[1])} L${mid(first, rest[0])}`;
  for (let i = 0; i < rest.length - 1; i++) {
    d += ` Q${f(rest[i][0])} ${f(rest[i][1])} ${mid(rest[i], rest[i + 1])}`;
  }
  return `${d} L${f(last[0])} ${f(last[1])}`;
};

/**
 * Turn an encoded polyline into SVG path data that fits a width×height box,
 * keeping the route's proportions (longitude is scaled by latitude so it isn't squashed),
 * plus where it starts and finishes, for markers.
 * The route is deliberately rough: points within `detail` units of a straight line
 * are dropped, leaving a sketch of the shape rather than every bend.
 */
export const polylineToRoute = (encoded: string, width: number, height: number, padding = 6, detail = 3): Route | null => {
  const points = decodePolyline(encoded);
  if (points.length < 2) {
    return null;
  }

  const midLat = (points.reduce((sum, [lat]) => sum + lat, 0) / points.length) * (Math.PI / 180);
  const xy = points.map(([lat, lng]) => [lng * Math.cos(midLat), -lat] as const);

  const xs = xy.map(([x]) => x);
  const ys = xy.map(([, y]) => y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((width - padding * 2) / (maxX - minX || 1), (height - padding * 2) / (maxY - minY || 1));
  const offsetX = (width - (maxX - minX) * scale) / 2;
  const offsetY = (height - (maxY - minY) * scale) / 2;

  const fitted = xy.map(([x, y]) => [(x - minX) * scale + offsetX, (y - minY) * scale + offsetY] as const);

  const corners = simplify(fitted, detail);
  const round = ([x, y]: Point): Point => [Number(x.toFixed(1)), Number(y.toFixed(1))];
  return { d: smoothPath(corners), start: round(corners[0]), finish: round(corners.at(-1)!) };
};
