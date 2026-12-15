import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/appError.js';

export type KeyypressMobileProvider = 'MTN_MOMO_RWA' | 'AIRTEL_RWA';

export interface KeyypressPayment {
  id: string;
  type: string;
  status: string;
  amount: number | string;
  currency: string;
  reference: string;
  mmoProvider: string | null;
  providerTransactionId: string | null;
  failure: { code: string; message: string | null } | null;
  metadata?: Record<string, string>;
}

export function isKeyypressPayConfigured(): boolean {
  // Never hit the live payment provider from tests, even when keys are present.
  if (env.NODE_ENV === 'test' || process.env.VITEST) return false;
  return Boolean(env.KEYYPRESS_PAY_BASE_URL && env.KEYYPRESS_PAY_API_KEY);
}

export function isKeyypressWebhookConfigured(): boolean {
  return Boolean(env.KEYYPRESS_PAY_WEBHOOK_SECRET);
}

export type KeyypressOutcome = 'pending' | 'succeeded' | 'failed';

const SUCCEEDED_STATUSES = new Set(['COMPLETED']);
const FAILED_STATUSES = new Set(['FAILED', 'REJECTED', 'EXPIRED', 'CANCELLED']);

/** PENDING, SUBMITTED, PROCESSING and any new word stay pending. */
export function classifyKeyypressStatus(status: string | null | undefined): KeyypressOutcome {
  const normalized = (status ?? '').trim().toUpperCase();
  if (SUCCEEDED_STATUSES.has(normalized)) return 'succeeded';
  if (FAILED_STATUSES.has(normalized)) return 'failed';
  return 'pending';
}

/**
 * Normalizes a Rwanda mobile number to 2507XXXXXXXX format required by KEYYPRESS Pay.
 */
export function toRwandaMsisdn(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 9 && digits.startsWith('7')) {
    return `250${digits}`;
  }
  return digits;
}

export function assertRwandaMsisdn(raw: string): string {
  const msisdn = toRwandaMsisdn(raw);
  if (!/^2507\d{8}$/.test(msisdn)) {
    throw new AppError(
      400,
      'INVALID_PAYER_PHONE',
      'Enter a valid Rwandan mobile money number (MTN 078/079 or Airtel 072/073)'
    );
  }
  return msisdn;
}

/**
 * Resolves the PawaPay operator code from a Rwandan MSISDN.
 * 072 / 073 -> AIRTEL_RWA, 078 / 079 -> MTN_MOMO_RWA.
 */
export function mmoProviderForMsisdn(msisdn: string): KeyypressMobileProvider {
  if (/^2507[23]\d{7}$/.test(msisdn)) {
    return 'AIRTEL_RWA';
  }
  return 'MTN_MOMO_RWA';
}

function apiBaseUrl(): string {
  return `${env.KEYYPRESS_PAY_BASE_URL.replace(/\/+$/, '')}/api/v1`;
}

/**
 * Starts a Mobile Money USSD push deposit via KEYYPRESS Pay (pay.keyypress.com).
 */
export async function createKeyypressDeposit(input: {
  idempotencyKey: string;
  amount: number;
  currency?: string;
  phoneNumber: string;
  mmoProvider: KeyypressMobileProvider;
  reference: string;
  description: string;
  metadata?: Record<string, string>;
}): Promise<KeyypressPayment> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.KEYYPRESS_PAY_TIMEOUT_MS);

  try {
    const res = await fetch(`${apiBaseUrl()}/payments/deposits`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.KEYYPRESS_PAY_API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': input.idempotencyKey,
      },
      body: JSON.stringify({
        amount: Math.round(input.amount),
        currency: input.currency ?? 'RWF',
        phoneNumber: input.phoneNumber,
        mmoProvider: input.mmoProvider,
        reference: input.reference,
        description: input.description,
        metadata: input.metadata ?? {},
      }),
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as
      | { data?: KeyypressPayment; error?: string }
      | null;

    if (!res.ok || !payload?.data) {
      const msg =
        (payload && typeof payload.error === 'string' && payload.error.trim()) ||
        'Could not start KEYYPRESS Pay mobile money prompt';
      throw new AppError(res.status >= 400 && res.status < 500 ? 400 : 502, 'KEYYPRESS_PAY_ERROR', msg);
    }

    return payload.data;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      502,
      'KEYYPRESS_PAY_UNREACHABLE',
      err instanceof Error ? err.message : 'Could not reach KEYYPRESS Pay'
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Initiates a Mobile Money payout disbursement to a driver via KEYYPRESS Pay (/api/v1/payments/payouts).
 */
export async function createKeyypressPayout(input: {
  idempotencyKey: string;
  amount: number;
  currency?: string;
  phoneNumber: string;
  mmoProvider: KeyypressMobileProvider;
  reference: string;
  description: string;
  customerMessage?: string;
  metadata?: Record<string, string>;
}): Promise<KeyypressPayment> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.KEYYPRESS_PAY_TIMEOUT_MS);

  try {
    const res = await fetch(`${apiBaseUrl()}/payments/payouts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.KEYYPRESS_PAY_API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': input.idempotencyKey,
      },
      body: JSON.stringify({
        amount: Math.round(input.amount),
        currency: input.currency ?? 'RWF',
        phoneNumber: input.phoneNumber,
        mmoProvider: input.mmoProvider,
        reference: input.reference,
        description: input.description,
        customerMessage: input.customerMessage ?? 'Ryder driver payout',
        metadata: input.metadata ?? {},
      }),
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as
      | { data?: KeyypressPayment; error?: string | { message?: string; code?: string } }
      | null;

    if (!res.ok || !payload?.data) {
      const errObj = payload?.error;
      const msg =
        (typeof errObj === 'string' && errObj.trim()) ||
        (errObj && typeof errObj === 'object' && typeof errObj.message === 'string' && errObj.message) ||
        'Could not initiate KEYYPRESS Pay driver payout';
      throw new AppError(
        res.status >= 400 && res.status < 500 ? 400 : 502,
        'KEYYPRESS_PAYOUT_ERROR',
        msg
      );
    }

    return payload.data;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      502,
      'KEYYPRESS_PAY_UNREACHABLE',
      err instanceof Error ? err.message : 'Could not reach KEYYPRESS Pay'
    );
  } finally {
    clearTimeout(timer);
  }
}

/** GET /payments?reference= — used when a webhook never arrives. */
export async function findKeyypressPaymentByReference(
  reference: string
): Promise<KeyypressPayment | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.KEYYPRESS_PAY_TIMEOUT_MS);
  try {
    const query = new URLSearchParams({ reference, type: 'DEPOSIT', limit: '5' });
    const res = await fetch(`${apiBaseUrl()}/payments?${query.toString()}`, {
      headers: {
        Authorization: `Bearer ${env.KEYYPRESS_PAY_API_KEY}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new AppError(502, 'KEYYPRESS_PAY_ERROR', 'Could not read the payment status');
    }
    const payload = (await res.json().catch(() => null)) as
      | { data?: { items?: unknown[] } | unknown[] }
      | null;
    const page = payload?.data;
    const items = Array.isArray(page) ? page : (page?.items ?? []);
    for (const item of items) {
      const p = item as Partial<KeyypressPayment> | null;
      if (p && p.id && p.status && p.reference === reference) {
        return p as KeyypressPayment;
      }
    }
    return null;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      502,
      'KEYYPRESS_PAY_UNREACHABLE',
      err instanceof Error ? err.message : 'Could not reach KEYYPRESS Pay'
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Verifies KEYYPRESS Pay webhook signature:
 *   X-Keyypress-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>
 */
export function verifyKeyypressSignature(
  secret: string,
  header: string | undefined,
  rawBody: string,
  toleranceSeconds = 300
): boolean {
  if (!secret || !header) return false;
  const parts: Record<string, string> = {};
  for (const piece of header.split(',')) {
    const idx = piece.indexOf('=');
    if (idx <= 0) continue;
    parts[piece.slice(0, idx).trim()] = piece.slice(idx + 1).trim();
  }
  const t = Number(parts.t);
  const v1 = parts.v1;
  if (!Number.isInteger(t) || !v1) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - t) > toleranceSeconds) return false;
  const expected = createHmac('sha256', secret)
    .update(`${t}.${rawBody}`)
    .digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(v1, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
