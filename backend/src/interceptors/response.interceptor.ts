import { Interceptor } from 'routing-controllers';
import type { Action, InterceptorInterface } from 'routing-controllers';
import type { Response } from 'express';
import { ApiSuccess } from '../utils/apiResponse.js';

function isExpressResponse(value: unknown): value is Response {
  return (
    value != null &&
    typeof value === 'object' &&
    typeof (value as Response).setHeader === 'function' &&
    typeof (value as Response).end === 'function'
  );
}

/**
 * Wraps every controller result in the API envelope the apps expect:
 * `{ ok: true, data }`, plus `meta` when a controller asks for it.
 *
 * Handlers that write the response themselves (SSE, OAuth redirects, cookie
 * responses) are left untouched.
 */
@Interceptor()
export class ResponseInterceptor implements InterceptorInterface {
  intercept(action: Action, result: unknown): unknown {
    if (action.response?.headersSent) return result;
    if (isExpressResponse(result)) return result;

    if (result instanceof ApiSuccess) {
      action.response?.status(result.statusCode);
      return {
        ok: true,
        data: result.data ?? null,
        ...(result.meta ? { meta: result.meta } : {}),
      };
    }

    if (result != null && typeof result === 'object' && 'ok' in result) {
      return result;
    }

    return { ok: true, data: result ?? null };
  }
}
