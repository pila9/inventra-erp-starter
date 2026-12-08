import { pbkdf2 as pbkdf2Callback, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const pbkdf2 = promisify(pbkdf2Callback);
const iterationCount = 310_000;
const keyBytes = 32;
const saltBytes = 16;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(saltBytes);
  const derived = await pbkdf2(password, salt, iterationCount, keyBytes, "sha256");
  return `pbkdf2$${iterationCount}$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [algorithm, iterationsValue, saltValue, expectedValue] = encoded.split("$");
  const iterations = Number(iterationsValue);
  if (algorithm !== "pbkdf2" || !Number.isSafeInteger(iterations) || iterations < 100_000 || iterations > 1_000_000) {
    return false;
  }
  const salt = Buffer.from(saltValue || "", "base64url");
  const expected = Buffer.from(expectedValue || "", "base64url");
  if (salt.length !== saltBytes || expected.length !== keyBytes) return false;
  const actual = await pbkdf2(password, salt, iterations, keyBytes, "sha256");
  return timingSafeEqual(actual, expected);
}
