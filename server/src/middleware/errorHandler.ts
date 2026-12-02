import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { ApiErrorBody, FieldValidationError } from '../types/student.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly roll_number?: string;
  public readonly details?: FieldValidationError[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    options?: {
      roll_number?: string;
      details?: FieldValidationError[];
    },
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.roll_number = options?.roll_number;
    this.details = options?.details;
  }
}

export function formatZodError(error: ZodError): FieldValidationError[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    message: issue.message,
  }));
}

export function notFoundHandler(req: Request, res: Response<ApiErrorBody>): void {
  res.status(404).json({
    error: `Endpoint ${req.method} ${req.originalUrl} does not exist.`,
    code: 'ROUTE_NOT_FOUND',
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorBody>,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: ApiErrorBody = {
      error: err.message,
      code: err.code,
    };
    if (err.roll_number) {
      body.roll_number = err.roll_number;
    }
    if (err.details && err.details.length > 0) {
      body.details = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Request validation failed. Check the highlighted fields.',
      code: 'VALIDATION_ERROR',
      details: formatZodError(err),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: 'Malformed JSON payload.',
      code: 'INVALID_JSON',
    });
    return;
  }

  console.error('[API Error]', err);
  res.status(500).json({
    error: 'An unexpected internal server error occurred.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
