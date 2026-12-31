import { fraction } from "../math";
import { claw, DARKEST, flat, light, limb, type Part, plume, shade } from "../raptor/parts";
import { EMPTY, ink, LINE } from "../raptor/skins";
import { type Joint, oval, type Point } from "../shapes";
import { type Moment, wave } from "./anatomy";

/** A fish in the middle of its leap, bent like a bow. It looks ahead, and its tail beats the air. */
export function fish({ turn }: Moment): Part[] {
  const beat = wave(turn) * 2.2;
  const y = 46;

  const spine: Joint[] = [
    [30, y + 7 + beat, 1.4],
    [35, y + 3.4 + beat * 0.5, 2.6],
    [42, y - 0.6, 5.2],
    [50, y - 2.4, 7.4],
    [58, y - 1.6, 7.2],
    [65, y + 1.4, 5],
    [70, y + 4.6, 2.2],
  ];

  const body = limb(
    spine,
    48,
    (at, dither) => {
      if (at.out > 1) return EMPTY;

      if (at.normalY > 0.34) {
        return ink("cream", shade(at.normalY * 0.93 - at.normalX * 0.3 - 0.42, dither));
      }

      const tone = light(at, dither);
      const isScale =
        at.along > 0.16 &&
        at.along < 0.74 &&
        fraction(at.distance / 3.4 + Math.abs(at.across) * 0.8) < 0.24;
      const isBand = fraction(at.distance / 9.5) < 0.26 && at.normalY < 0.05 && at.along < 0.72;

      if (isBand) return ink("violet", Math.min(DARKEST, tone));

      return ink("pink", Math.min(DARKEST, tone + (isScale ? 1 : 0)));
    },
    { casts: true },
  );

  const tail: Point = [31, y + 6.6 + beat];
  const fin = { from: "gold", to: "violet", dip: 0.55 } as const;

  const gill = limb(
    [
      [60.6, y - 5.6, 0.6],
      [59, y - 1, 0.8],
      [60.4, y + 4, 0.6],
    ],
    10,
    ({ out }) => (out > 1 ? EMPTY : ink("pink", DARKEST)),
  );

  const teeth = [66, 68.2].map((x) =>
    claw([
      [x, y + 4.4, 0.8],
      [x - 0.4, y + 6.6, 0.3],
    ]),
  );

  return [
    plume(...tail, Math.PI - 0.75 + beat * 0.05, 15, 3.2, { ...fin, darker: 1 }),
    plume(...tail, Math.PI + 0.62 + beat * 0.05, 15, 3.2, fin),
    plume(47, y - 7, Math.PI + 0.95, 11, 2.8, { ...fin, darker: 1 }),
    plume(51, y - 8.4, Math.PI + 1.05, 12, 3, fin),
    plume(47, y + 4.4, Math.PI - 0.95, 8, 2, { ...fin, darker: 1 }),
    body,
    ...teeth,
    gill,
    plume(56, y + 2, Math.PI - 0.6 + beat * 0.08, 11, 2.6, fin),
    flat("eye", LINE, oval(64, y - 1.4, 2.5, 2.4)),
    flat("eye", 1, oval(64, y - 1.4, 1.8, 1.7)),
    flat("eye", LINE, oval(64.5, y - 1.4, 0.8, 1.3)),
    flat("eye", 0, oval(65, y - 2.1, 0.6, 0.6)),
  ];
}
