export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function errorResponse(
  message: string,
  code = 'INTERNAL_SERVER_ERROR',
  details?: unknown
): ApiErrorBody {
  return {
    ok: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
}

/**
 * Marker for a successful response.
 *
 * Controllers return plain data and the `ResponseInterceptor` wraps it in
 * `{ ok: true, data }`. Wrap explicitly with `ok()` when the status code or
 * the `meta` block must be set (for example 201 Created or pagination totals).
 */
export class ApiSuccess<T> {
  constructor(
    readonly data: T,
    readonly meta?: Record<string, unknown>,
    readonly statusCode = 200
  ) {}
}

export function ok<T>(data: T, meta?: Record<string, unknown>, statusCode = 200): ApiSuccess<T> {
  return new ApiSuccess(data, meta, statusCode);
}

export function created<T>(data: T, meta?: Record<string, unknown>): ApiSuccess<T> {
  return new ApiSuccess(data, meta, 201);
}
