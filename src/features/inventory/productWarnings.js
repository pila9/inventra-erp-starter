const commonColors = ["black", "white", "red", "blue", "green", "pink", "yellow", "brown", "grey", "gray", "beige"];

const clean = (text) => (text ?? "").trim().toLowerCase();
/** Splits on spaces, hyphens and brackets, so "bag-black" and "Bag (black)" both contain "black". */
const words = (text) => clean(text).split(/[\s\-_(),/]+/);

/**
 * Likely mistakes in a shop product, found while staff type. These only warn: a name such as
 * "Black Top and White Trousers" is fine, so nothing here blocks saving.
 * `form` is the product form, `others` are the other products, `hasPhoto` covers old and new photos.
 */
export function productWarnings(form, others, hasPhoto) {
  const name = clean(form.name);
  const section = form.shopCategory;
  if (form.category !== "Finished Good" || !section || section === "none" || !name) return [];

  const warnings = [];
  const inName = words(form.name);
  const color = [clean(form.color), ...commonColors].find((candidate) => candidate && inName.includes(candidate));
  if (color) {
    warnings.push(
      `The name contains "${color}". For one product in several colors, keep the color only in the Color box.`,
    );
  }
  const size = clean(form.size);
  if (size && inName.includes(size))
    warnings.push(`The name contains the size "${size}". Keep it only in the Size box.`);
  if (inName.includes("test")) warnings.push("This looks like a test product, and customers will see it.");

  const sameName = others.filter((other) => other.category === "Finished Good" && clean(other.name) === name);
  const elsewhere = sameName.find((other) => other.shopCategory && other.shopCategory !== section);
  if (elsewhere) {
    warnings.push(`The same name is in ${elsewhere.shopCategory}, so the shop shows them as separate products.`);
  }
  // The shop shares one photo between the sizes of a color, and one description between all of them.
  const siblings = sameName.filter((other) => other.shopCategory === section);
  if (!hasPhoto && !siblings.some((other) => other.image && clean(other.color) === clean(form.color))) {
    warnings.push("No photo yet. Add one for each color.");
  }
  if (!clean(form.description) && !siblings.some((other) => clean(other.description))) {
    warnings.push("No description yet. Customers want to know about material and fit.");
  }
  return warnings;
}
