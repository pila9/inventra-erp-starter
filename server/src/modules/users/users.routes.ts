import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { hashPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { currentUser } from "../../middleware/auth.js";
import { assertNotDemoAccount } from "./users.demo.js";
import { presentUser, userDetails } from "./users.presenter.js";
import { parseUserAccount } from "./users.schema.js";
import { assertAnotherActiveAdmin, findEmail, isActiveAdmin, permissionRows } from "./users.service.js";

export const usersRouter = Router();

usersRouter.get(
  "/",
  route(async (_request, response) => {
    const users = await prisma.userAccount.findMany({ include: userDetails, orderBy: { createdAt: "desc" } });
    response.json(users.map(presentUser));
  }),
);

usersRouter.post(
  "/",
  route(async (request, response) => {
    const input = valid(parseUserAccount(request.body, true));
    if (!input.password) throw new HttpError(400, "Set an initial password for this user.");
    const user = await prisma.userAccount.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        role: input.role,
        status: input.status,
        permissions: { create: permissionRows(input.permissions) },
      },
      include: userDetails,
    });
    response.status(201).json(presentUser(user));
  }),
);

usersRouter.patch(
  "/:id",
  route(async (request, response) => {
    const id = requireId(request, "User");
    const input = valid(parseUserAccount(request.body));
    assertNotDemoAccount(await findEmail(id));
    const isSelf = currentUser(response).id === id;
    if (isSelf && input.status !== "ACTIVE") {
      throw new HttpError(409, "You cannot disable the account you are currently using.");
    }
    if (isSelf && input.password) {
      throw new HttpError(409, "Use another administrator account to change your password.");
    }
    if ((input.role !== "ADMIN" || input.status !== "ACTIVE") && (await isActiveAdmin(id))) {
      await assertAnotherActiveAdmin(id, "The last active administrator cannot be disabled or demoted.");
    }
    const user = await prisma.userAccount.update({
      where: { id },
      data: {
        fullName: input.fullName,
        email: input.email,
        passwordHash: input.password ? await hashPassword(input.password) : undefined,
        role: input.role,
        status: input.status,
        permissions: { deleteMany: {}, create: permissionRows(input.permissions) },
      },
      include: userDetails,
    });
    if (input.password || input.status !== "ACTIVE") {
      await prisma.authSession.deleteMany({ where: { userId: id } });
    }
    response.json(presentUser(user));
  }),
);

usersRouter.delete(
  "/:id",
  route(async (request, response) => {
    const id = requireId(request, "User");
    if (currentUser(response).id === id) {
      throw new HttpError(409, "You cannot remove the account you are currently using.");
    }
    assertNotDemoAccount(await findEmail(id));
    if (await isActiveAdmin(id)) {
      await assertAnotherActiveAdmin(id, "The last active administrator cannot be removed.");
    }
    await prisma.userAccount.delete({ where: { id } });
    response.status(204).end();
  }),
);
