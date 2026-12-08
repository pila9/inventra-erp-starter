import { shopSections } from "../../constants/labels.js";
import { resizePhoto } from "./resizePhoto.js";

/** The part of the product form that controls how a product looks in the online shop. */
export function ShopFields({ bind, colorRequired, sellable, photo, currentPhoto, onPhoto, onError }) {
  async function choose(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      onError("");
      onPhoto(await resizePhoto(file));
    } catch (error) {
      onError(error.message);
    }
  }

  const preview = photo || currentPhoto;

  return (
    <fieldset className="shop-fields">
      <legend>Online shop</legend>
      <div className="form-grid">
        <label>
          Shop section
          <select required={sellable} {...bind("shopCategory")}>
            <option value="" disabled>
              Choose…
            </option>
            <option value="none">Not sold online</option>
            {shopSections.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          {colorRequired ? "Color" : "Color (optional)"}
          <input required={colorRequired} maxLength="30" placeholder="Black, Pink" {...bind("color")} />
        </label>
        <label>
          Size (optional)
          <input maxLength="20" placeholder="S, M, 50 ml" {...bind("size")} />
        </label>
      </div>
      <label>
        Description
        <textarea maxLength="2000" rows="3" {...bind("description")} />
      </label>
      <label>
        Photo
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} />
      </label>
      {preview && <img src={preview} alt="Product preview" />}
      <small>
        {sellable
          ? "Saving updates the shop. Products with the same name show as one item, with a choice of color and size. Add one photo for each color."
          : "Only Finished Goods are shown in the shop."}
      </small>
    </fieldset>
  );
}
