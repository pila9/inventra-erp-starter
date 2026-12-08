import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { sendImage } from "../../lib/image.js";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { parseSlide } from "./slides.schema.js";
import { listSlides } from "./slides.service.js";

/** Staff management of the shop's promotion slides. Needs the inventory permission. */
export const slidesRouter = Router();

const staffImagePath = (id: number) => `/api/products/slides/${id}/image`;
const staffList = () => listSlides(staffImagePath);

slidesRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await staffList());
  }),
);

// Changes answer with the whole list, which stays small.
slidesRouter.post(
  "/",
  route(async (request, response) => {
    const { image, ...data } = valid(parseSlide(request.body));
    if (!image) throw new HttpError(400, "Choose a picture for the slide.");
    await prisma.shopSlide.create({ data: { ...data, image } });
    response.status(201).json(await staffList());
  }),
);

slidesRouter.patch(
  "/:id",
  route(async (request, response) => {
    const id = requireId(request, "Slide");
    await prisma.shopSlide.update({ where: { id }, data: valid(parseSlide(request.body)) });
    response.json(await staffList());
  }),
);

slidesRouter.delete(
  "/:id",
  route(async (request, response) => {
    await prisma.shopSlide.delete({ where: { id: requireId(request, "Slide") } });
    response.json(await staffList());
  }),
);

slidesRouter.get(
  "/:id/image",
  route(async (request, response) => {
    const slide = await prisma.shopSlide.findUnique({ where: { id: requireId(request, "Slide") } });
    if (!slide) throw new HttpError(404, "Picture not found.");
    sendImage(response, slide.image, "private, max-age=3600");
  }),
);
