import { Prisma } from "@prisma/client";
import type { ErrorRequestHandler } from "express";
import { HttpError } from "../lib/httpError.js";

const prismaErrors: Record<string, [status: number, message: string]> = {
  P2002: [409, "A record with this unique value already exists."],
  P2025: [404, "That record no longer exists."],
  P2003: [409, "This product is referenced by an order and cannot be deleted."],
};

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && prismaErrors[error.code]) {
    const [status, message] = prismaErrors[error.code];
    response.status(status).json({ error: message });
    return;
  }
  console.error("API request failed:", error);
  response.status(500).json({ error: "An unexpected server error occurred." });
};
