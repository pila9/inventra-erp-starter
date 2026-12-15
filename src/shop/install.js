/**
 * What to tell a visitor about putting the shop on their phone's home screen.
 * "installed": already opened from the home screen. "prompt": the browser can install it with one tap.
 * "ios" and "android": show the steps. "none": a computer, so say nothing.
 */
export function installAdvice({ userAgent = "", touchPoints = 0, standalone = false, canPrompt = false }) {
  if (standalone) return "installed";
  if (canPrompt) return "prompt";
  // iPads say they are Macs, so a Mac with a touch screen is an iPad.
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && touchPoints > 1)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "none";
}
