import type { Order, Painted } from "./painter";
import { paintSubject } from "./subjects";

addEventListener("message", ({ data }: MessageEvent<Order>) => {
  const { name, subject, scale, night } = data;
  const canvas = paintSubject(subject, scale, night) as unknown as OffscreenCanvas;
  const picture = canvas.transferToImageBitmap();

  postMessage({ name, scale, picture } satisfies Painted, { transfer: [picture] });
});
