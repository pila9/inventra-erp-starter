import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { installAdvice } from "../../src/shop/install.js";

const iPhone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";

test("each kind of visitor gets the right advice", () => {
  assert.equal(installAdvice({ userAgent: iPhone }), "ios");
  assert.equal(installAdvice({ userAgent: android }), "android");
  assert.equal(installAdvice({ userAgent: android, canPrompt: true }), "prompt", "one tap beats written steps");
  assert.equal(installAdvice({ userAgent: mac }), "none", "a computer is told nothing");
  assert.equal(
    installAdvice({ userAgent: mac, touchPoints: 5 }),
    "ios",
    "an iPad says it is a Mac, but has a touch screen",
  );
  assert.equal(installAdvice({ userAgent: iPhone, standalone: true }), "installed", "already on the home screen");
  assert.equal(installAdvice({ userAgent: android, canPrompt: true, standalone: true }), "installed");
});

test("the manifest and its icons are what a phone needs to install the shop", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/shop");
  assert.ok(manifest.name && manifest.short_name);
  assert.ok(manifest.theme_color && manifest.background_color);
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.purpose === "maskable"));
  for (const icon of manifest.icons) {
    const picture = readFileSync(`public${icon.src}`);
    assert.equal(picture.subarray(1, 4).toString(), "PNG", `${icon.src} is a PNG`);
    const [width, height] = [picture.readUInt32BE(16), picture.readUInt32BE(20)];
    assert.equal(`${width}x${height}`, icon.sizes, `${icon.src} really is ${icon.sizes}`);
  }
});

test("the shop page links the manifest and the iPhone icon, and the admin page does not", () => {
  const shop = readFileSync("shop.html", "utf8");
  assert.match(shop, /<link rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(shop, /<link rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png"/);
  assert.equal(readFileSync("public/icons/apple-touch-icon.png").readUInt32BE(16), 180);
  assert.doesNotMatch(readFileSync("index.html", "utf8"), /manifest/);
});
