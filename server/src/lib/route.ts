import type { NextFunction, Request, RequestHandler, Response } from "express";
import { HttpError } from "./httpError.js";
import type { Parsed } from "./validation.js";

/** Wraps an async handler so thrown errors reach the error middleware. */
export function route(
  handler: (request: Request, response: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (request, response, next) => {
    handler(request, response, next).catch(next);
  };
}

/** Reads the `:id` route parameter, or answers 400. */
export function requireId(request: Request, label: string): number {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(400, `${label} ID must be a positive integer.`);
  }
  return id;
}

/** Unwraps a validator result: a string is an error message and becomes a 400. */
export function valid<T>(parsed: Parsed<T>): T {
  if (typeof parsed === "string") throw new HttpError(400, parsed);
  return parsed;
}
