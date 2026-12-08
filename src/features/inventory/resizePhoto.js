const maxSide = 900;
const maxLength = 280_000;

/** Shrinks a chosen picture in the browser to a small JPEG data URL. */
export async function resizePhoto(file, largest = maxSide) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That file is not a picture this browser can read. Try a JPG or PNG.");
  });
  for (let side = largest; side >= 300; side -= 150) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.82);
    if (data.length <= maxLength) return data;
  }
  throw new Error("That photo is too detailed. Try another one.");
}
