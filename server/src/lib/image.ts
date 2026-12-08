import type { Response } from "express";

/** Sends a stored `data:` URL picture as a real image response. */
export function sendImage(response: Response, dataUrl: string, cacheControl: string) {
  const [header, base64] = dataUrl.split(",");
  response.setHeader("Content-Type", header.slice("data:".length, header.indexOf(";")));
  response.setHeader("Cache-Control", cacheControl);
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.send(Buffer.from(base64, "base64"));
}
