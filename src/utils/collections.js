/** Returns a new list with the item of the same `id` swapped for `next`. */
export const replaceById = (list, next) => list.map((item) => (item.id === next.id ? next : item));
