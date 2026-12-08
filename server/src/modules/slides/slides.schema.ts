import { isOneOf, isRecord, type Parsed } from "../../lib/validation.js";
import { parseProductImage, shopSections } from "../products/products.schema.js";

/** Keep in sync with `slideLabels` in `src/constants/labels.js`. */
export const slideLabels = ["Promotion", "Discount", "New arrival", "Coming soon"] as const;

export type SlideInput = {
  label: string;
  title: string;
  text: string;
  section: string;
  active: boolean;
  image?: string;
};

export function parseSlide(value: unknown): Parsed<SlideInput> {
  if (!isRecord(value)) return "A slide object is required.";
  const { label, title, text = "", section = "", active = true, image } = value;
  if (!isOneOf(slideLabels, label)) return "Choose a valid slide type.";
  if (typeof title !== "string" || !title.trim() || title.trim().length > 80) {
    return "Enter a title of up to 80 characters.";
  }
  if (typeof text !== "string" || text.trim().length > 160) return "Text must be 160 characters or fewer.";
  if (!isOneOf(shopSections, section)) return "Choose a valid shop section.";
  if (typeof active !== "boolean") return "Choose whether the slide is shown.";
  const input = { label, title: title.trim(), text: text.trim(), section, active };
  // An edit without a picture keeps the current one.
  if (image === undefined) return input;
  const picture = parseProductImage({ data: image });
  return typeof picture === "string" ? picture : { ...input, image: picture.data };
}
