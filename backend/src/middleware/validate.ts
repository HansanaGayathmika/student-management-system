import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

// Validates req.body against a Zod schema.
// On success, req.body is replaced with the cleaned, typed data.
// On failure, the ZodError goes to the global error handler (400).
export const validateBody =
  (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return next(result.error);
    req.body = result.data;
    next();
  };