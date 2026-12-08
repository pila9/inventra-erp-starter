import { prisma } from "../../lib/prisma.js";

/** Every column except the picture, which is large and fetched separately. */
const slideFields = {
  id: true,
  label: true,
  title: true,
  text: true,
  section: true,
  active: true,
  updatedAt: true,
} as const;

/** Newest first. `imagePath` builds the address of each slide's picture. */
export async function listSlides(imagePath: (id: number) => string, where: { active?: boolean } = {}, take?: number) {
  const slides = await prisma.shopSlide.findMany({ where, take, select: slideFields, orderBy: { id: "desc" } });
  // The version changes with the slide, so a new picture is fetched.
  return slides.map(({ updatedAt, ...slide }) => ({
    ...slide,
    imageUrl: `${imagePath(slide.id)}?v=${updatedAt.getTime()}`,
  }));
}
