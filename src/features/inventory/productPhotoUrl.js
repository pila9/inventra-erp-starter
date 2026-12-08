/** The photo's address, which changes when the photo does so browsers fetch the new one. */
export const productPhotoUrl = (product) =>
  `/api/shop/images/${product.id}?v=${new Date(product.image.updatedAt).getTime()}`;
