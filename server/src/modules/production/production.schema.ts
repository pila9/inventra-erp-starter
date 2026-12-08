import { isPositiveInteger, isQuantity, isRecord, parseLineItems, type Parsed } from "../../lib/validation.js";

export type ProductionOrderInput = {
  outputProductId: number;
  quantity: number;
  materials: { productId: number; quantityPerUnit: number }[];
};

export function parseProductionOrder(value: unknown): Parsed<ProductionOrderInput> {
  if (!isRecord(value)) return "A production order object is required.";
  const { outputProductId, quantity, materials } = value;
  if (!isPositiveInteger(outputProductId)) return "Choose a finished product.";
  if (!isQuantity(quantity)) return "Production quantity must be a positive whole number.";
  const parsedMaterials = parseLineItems(materials, "quantityPerUnit", {
    count: "Add between 1 and 50 raw materials.",
    shape: "Each material must be an object.",
    product: "Each material must reference a valid product.",
    quantity: "Material quantity per unit must be a positive whole number.",
    duplicate: "A raw material may only be added once.",
  });
  if (typeof parsedMaterials === "string") return parsedMaterials;
  if (parsedMaterials.some((material) => material.productId === outputProductId)) {
    return "The finished product cannot also be a raw material.";
  }
  return { outputProductId, quantity, materials: parsedMaterials };
}
