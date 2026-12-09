import { lookup } from "node:dns";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP } from "node:net";
import { HttpError } from "./httpError.js";

/** Largest picture we will download. */
const maxBytes = 3_000_000;
const maxRedirects = 3;
const timeoutMs = 10_000;

/** Addresses that are not on the public internet. A link to one of these is refused. */
const privateRanges = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  privateRanges.addSubnet(address, prefix, "ipv4");
}
for (const [address, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  privateRanges.addSubnet(address, prefix, "ipv6");
}

export function isPublicAddress(address: string): boolean {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  const target = mapped ? mapped[1]! : address;
  const family = isIP(target);
  return family !== 0 && !privateRanges.check(target, family === 4 ? "ipv4" : "ipv6");
}

/** The picture's real type, read from its first bytes (not from what the website claims). */
export function imageType(bytes: Buffer): "jpeg" | "png" | "webp" | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length > 4 && bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return "png";
  if (bytes.length > 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return "webp";
  }
  return null;
}

type Reply = { status: number; location?: string; body: Buffer };

function getOnce(url: URL): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const send = url.protocol === "https:" ? httpsRequest : httpRequest;
    const request = send(
      url,
      {
        method: "GET",
        timeout: timeoutMs,
        headers: { "user-agent": "Mozilla/5.0 (product photo import)", accept: "image/jpeg,image/png,image/webp" },
        // The address is checked at the moment of connecting, so a website cannot swap in a private one.
        lookup: (host, options, callback) =>
          lookup(host, options, (error, found) => {
            if (error) return (callback as (error: Error) => void)(error);
            const addresses = (
              Array.isArray(found) ? found : [{ address: found as string, family: isIP(found as string) }]
            ).filter((entry) => isPublicAddress(entry.address));
            const reply = callback as unknown as (error: Error | null, address?: unknown, family?: number) => void;
            if (!addresses.length) return reply(new Error("Not a public website."));
            // Node may ask for one address or for all of them.
            if (options.all) return reply(null, addresses);
            reply(null, addresses[0]!.address, addresses[0]!.family);
          }),
      },
      (response) => {
        const status = response.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          response.resume();
          return resolve({ status, location: response.headers.location, body: Buffer.alloc(0) });
        }
        const parts: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) {
            response.destroy(new Error("too big"));
            return;
          }
          parts.push(chunk);
        });
        response.on("end", () => resolve({ status, body: Buffer.concat(parts) }));
        response.on("error", reject);
      },
    );
    request.on("timeout", () => request.destroy(new Error("timeout")));
    request.on("error", reject);
    request.end();
  });
}

/** Downloads a picture from a public web address and returns it as a data URL. Throws a plain-language HttpError. */
export async function fetchPublicImage(link: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    throw new HttpError(400, "That is not a web address.");
  }
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    if (!["http:", "https:"].includes(url.protocol)) throw new HttpError(400, "Use a link that starts with https://");
    if (url.username || url.password) throw new HttpError(400, "That link is not allowed.");
    if (url.port && !["80", "443"].includes(url.port)) throw new HttpError(400, "That link is not allowed.");
    if (isIP(url.hostname.replace(/^\[|\]$/g, "")) && !isPublicAddress(url.hostname.replace(/^\[|\]$/g, ""))) {
      throw new HttpError(400, "That link is not a public website.");
    }
    let reply: Reply;
    try {
      reply = await getOnce(url);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message === "too big") throw new HttpError(400, "That picture is too big (over 3 MB).");
      if (message === "Not a public website.") throw new HttpError(400, "That link is not a public website.");
      throw new HttpError(400, "Could not download that link.");
    }
    if (reply.status >= 300 && reply.status < 400 && reply.location) {
      try {
        url = new URL(reply.location, url);
      } catch {
        throw new HttpError(400, "Could not download that link.");
      }
      continue;
    }
    if (reply.status !== 200)
      throw new HttpError(400, `The website answered ${reply.status}. Use a direct picture link.`);
    const type = imageType(reply.body);
    if (!type) throw new HttpError(400, "That link is not a JPG, PNG or WebP picture. Use a direct picture link.");
    return `data:image/${type};base64,${reply.body.toString("base64")}`;
  }
  throw new HttpError(400, "That link redirects too many times.");
}
