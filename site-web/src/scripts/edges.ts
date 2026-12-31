import { createCanvas } from "../world/stamp";
import { cellSize } from "./hero";

/** The height of the hills, in pixels of the picture. */
const HEIGHT = 9;

/** Every section begins with a line of hills. It is a mask, so its color changes with the page. */
export function startEdges() {
  const edges = [...document.querySelectorAll<HTMLElement>(".band > .edge")];

  let drawn = "";

  const draw = () => {
    const cell = cellSize();
    const width = Math.ceil(document.documentElement.clientWidth / cell);

    if (drawn === `${width} ${cell}`) return;

    drawn = `${width} ${cell}`;

    edges.forEach((edge, index) => {
      const context = createCanvas(width * cell, HEIGHT * cell);

      for (let x = 0; x < width; x += 1) {
        const wave = Math.sin(x * 0.031 + index * 2.1) * 2.4 + Math.sin(x * 0.083 + index) * 1.3;
        const top = Math.round(5 - wave);

        context.fillRect(x * cell, top * cell, cell, (HEIGHT - top) * cell);
      }

      edge.style.height = `${HEIGHT * cell}px`;
      edge.style.maskImage = `url(${context.canvas.toDataURL()})`;
    });
  };

  draw();
  addEventListener("resize", draw);
}
