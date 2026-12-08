/** A product's name with its color and size, so look-alike rows can be told apart. */
export function productLabel({ name, color, size }) {
  const details = [color, size].filter(Boolean).join(", ");
  return details ? `${name} (${details})` : name;
}
