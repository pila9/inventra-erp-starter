import { slidesApi } from "../../api/index.js";
import { useMountEffect } from "../../hooks/useMountEffect.js";
import { useResource } from "../../hooks/useResource.js";

const noSlides = [];

/** The shop's promotion slides, loaded when the dialog opens. */
export function useSlides() {
  const slides = useResource(slidesApi.list, { initial: noSlides });
  const { setData, load } = slides;
  useMountEffect(() => {
    load();
  });

  /** Creates a slide, or updates it when `id` is given. The server answers with the new list. */
  async function save(id, input) {
    setData(id ? await slidesApi.update(id, input) : await slidesApi.create(input));
  }

  async function remove(id) {
    setData(await slidesApi.remove(id));
  }

  return { ...slides, save, remove };
}
