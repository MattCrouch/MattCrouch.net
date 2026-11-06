/**
 * A pixel-art "men at work" road sign, as SVG rects: a yellow diamond with a
 * black border, a white cut line round it, and a worker shovelling.
 * Rows are merged into runs so it's a few dozen rects, not hundreds.
 */
const SIZE = 34;
const WORKER = [
  "........####....",
  ".......######...",
  ".......######...",
  ".......######...",
  "........####....",
  ".##....###......",
  "..#######.#.....",
  "...########.....",
  "....#######.....",
  "....######.#....",
  "....##..##..#...",
  "....##..##...#..",
  "...##....##...##",
  "...##....##..###",
  "..##.....##.####",
  "..##......######",
];
const OFFSET = 9;

const colourAt = (x: number, y: number) => {
  const c = SIZE / 2;
  const d = Math.abs(x + 0.5 - c) + Math.abs(y + 0.5 - c);
  if (d > 16.6) return null;
  if (d > 15.2) return "#fff";
  if (d > 13.6) return "#17182c";
  const row = WORKER[y - OFFSET];
  if (row?.[x - OFFSET] === "#") return "#17182c";
  return "#ffcc00";
};

export const SIGN_SIZE = SIZE;

export const signRects = () => {
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  for (let y = 0; y < SIZE; y++) {
    let run: (typeof rects)[number] | null = null;
    for (let x = 0; x < SIZE; x++) {
      const fill = colourAt(x, y);
      if (run && fill === run.fill) {
        run.w++;
        continue;
      }
      if (run) rects.push(run);
      run = fill ? { x, y, w: 1, fill } : null;
    }
    if (run) rects.push(run);
  }
  return rects;
};
