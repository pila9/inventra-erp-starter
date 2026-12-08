/**
 * Throw this anywhere inside a route handler to answer with `{ error: message }`.
 * `middleware/errorHandler.ts` turns it into the response.
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
