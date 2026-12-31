import { createCanvas } from "./stamp";
import type { Easel, Shade, View } from "./view";

/** Paints the columns FROM to TO of a land, each at its own place along the way. */
export type PaintColumns = (context: CanvasRenderingContext2D, from: number, to: number) => void;

/** The parts of a ring of WIDE columns that hold the columns FROM to TO of the way. */
export function piecesOf(from: number, to: number, wide: number) {
  const pieces: { from: number; to: number; base: number }[] = [];

  for (let start = from; start < to;) {
    const base = Math.floor(start / wide) * wide;
    const end = Math.min(to, base + wide);

    pieces.push({ from: start, to: end, base });
    start = end;
  }

  return pieces;
}

/** So many columns stay after they have left, because a fall can throw the picture back a little. */
const BEHIND = 12;

/** Which columns a ring of WIDE columns holds. */
export class Reach {
  private low = 0;
  private high = 0;

  constructor(private readonly wide: number) {}

  forget() {
    this.high = this.low;
  }

  /** Tells which columns are missing for the picture between FROM and TO, and counts them as there. */
  extend(from: number, to: number): { from: number; to: number } {
    const isNear = from >= this.low && from < this.high;
    const start = isNear ? Math.min(to, this.high) : from;

    if (!isNear) this.low = from;

    this.high = isNear ? Math.max(this.high, to) : to;
    this.low = Math.max(this.low, this.high - this.wide);

    return { from: start, to };
  }
}

/** A row of the land that moves by. What is seen stays painted, and only the columns that come into
 * sight are new. The canvas is a ring: each new column takes the place of one that has left. */
export class Strip {
  private readonly context: CanvasRenderingContext2D;
  private readonly wide: number;
  private readonly held: Reach;
  private from = 0;

  constructor(
    private readonly width: number,
    private readonly height: number,
    /** Where it begins, from the upper edge of the picture. */
    private readonly top = 0,
    /** How many columns to the left still paint into a column. */
    private readonly overlap = 0,
  ) {
    this.wide = width + BEHIND;
    this.held = new Reach(this.wide);
    this.context = createCanvas(this.wide, height);
  }

  /** Nothing that it shows is right any more. */
  forget() {
    this.held.forget();
  }

  /** Paints what is missing of the picture that begins at the column SHIFT. */
  reach(shift: number, paint: PaintColumns) {
    const { context, width, wide, height, top, overlap } = this;
    const missing = this.held.extend(shift, shift + width);

    this.from = shift;

    for (const { from, to, base } of piecesOf(missing.from, missing.to, wide)) {
      context.save();
      context.translate(-base, -top);
      context.beginPath();
      context.rect(from, top, to - from, height);
      context.clip();
      context.clearRect(from, top, to - from, height);
      paint(context, from - overlap, to);
      context.restore();
    }
  }

  /** Copies the picture that was reached last. */
  draw(context: CanvasRenderingContext2D) {
    const { width, wide, height, top, from } = this;
    const { canvas } = this.context;

    for (const { from: start, to, base } of piecesOf(from, from + width, wide)) {
      const across = to - start;

      context.drawImage(canvas, start - base, 0, across, height, start - from, top, across, height);
    }
  }
}

/** Something that stands all along the way, and looks the same whenever one comes by. */
export interface Row {
  name: string;
  /** How fast it moves, compared with the ground. */
  speed: number;
  /** What its outline depends on, besides the size of the picture. */
  form: string;
  /** How many columns to the left still paint into a column. */
  overlap?: number;
  /** Between which parts of the height it stays, because what is empty takes time to copy too. */
  band?: readonly [top: number, bottom: number];
  paint(easel: Easel): PaintColumns;
}

/** Three rows of hills in three lights, and what lies on the ground or hangs from above. */
const KEPT = 14;

const shiftOf = ({ offset }: View, { speed }: Row) => Math.round(offset * speed);

/** Paints all of ROW anew. */
export function paintRow(view: View, row: Row) {
  const { context, width } = view;
  const shift = shiftOf(view, row);

  context.save();
  context.translate(-shift, 0);
  row.paint(view)(context, shift - (row.overlap ?? 0), shift + width);
  context.restore();
}

function stripFor({ width, height }: View, { overlap, band: [from, to] = [0, 1] }: Row): Strip {
  const top = Math.floor(height * from);

  return new Strip(width, Math.ceil(height * to) - top, top, overlap);
}

/** All rows of a landscape, each in the lights that are seen. */
export class Strips {
  private readonly strips = new Map<string, { strip: Strip; look: string }>();
  private size = "";

  draw(view: View, row: Row) {
    const { context, mood } = view;

    if (!mood) return this.reach(view, row, "now", view.light, view).draw(context);

    const { from, to, amount } = mood;

    if (amount < 1) this.prepare(view, row, from).draw(context);

    const strip = this.prepare(view, row, to);

    // Both have the same outline, so whatever is seen through the upper one is the lower one.
    if (amount < 1) view.brush.faded(amount, () => strip.draw(context));
    else strip.draw(context);
  }

  /** Paints what is missing of ROW in a light, also in one that comes soon. */
  prepare(view: View, row: Row, shade: Shade): Strip {
    return this.reach(view, row, shade.name, shade.name, view.in(shade));
  }

  private reach(view: View, row: Row, place: string, light: string, easel: Easel): Strip {
    const { width, height, unit } = view;
    const size = `${width} ${height} ${unit}`;

    if (size !== this.size) this.strips.clear();
    this.size = size;

    const name = `${row.name} ${place}`;
    const look = `${light} ${row.form}`;
    const known = this.strips.get(name) ?? { strip: stripFor(view, row), look };

    if (known.look !== look) known.strip.forget();
    known.look = look;

    // The last one used moves to the end, so the first is the one that nobody has needed longest.
    this.strips.delete(name);
    this.strips.set(name, known);
    if (this.strips.size > KEPT) this.strips.delete(this.strips.keys().next().value!);

    known.strip.reach(shiftOf(view, row), row.paint(easel));

    return known.strip;
  }
}
