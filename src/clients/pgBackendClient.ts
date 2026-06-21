import { config } from '../config.js';
import type { PaymentSessionData, PgApiResponse } from '../types.js';

function basicAuthHeader(): string {
  const token = Buffer.from(
    `${config.pgBackendAccessId}:${config.pgBackendSecretKey}`,
  ).toString('base64');
  return `Basic ${token}`;
}

async function pgFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<PgApiResponse<T>> {
  const url = `${config.pgBackendBaseUrl}/api/v1${path}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: basicAuthHeader(),
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const body = (await response.json()) as PgApiResponse<T>;
  if (!response.ok) {
    throw new Error(
      body.message ?? `pgbackend request failed (${response.status})`,
    );
  }
  return body;
}

export async function createPaymentSession(input: {
  amount: number;
  currency: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  idempotencyKey: string;
}): Promise<PaymentSessionData> {
  const result = await pgFetch<PaymentSessionData>('/payment-sessions', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  if (!result.success || !result.data) {
    throw new Error(result.message ?? 'Failed to create payment session');
  }

  return result.data;
}

export async function getPaymentSession(
  sessionId: string,
): Promise<PaymentSessionData> {
  const result = await pgFetch<PaymentSessionData>(
    `/payment-sessions/${encodeURIComponent(sessionId)}`,
  );

  if (!result.success || !result.data) {
    throw new Error(result.message ?? 'Failed to fetch payment session');
  }

  return result.data;
}

export function buildCheckoutUrl(sessionId: string): string {
  const base = config.checkoutBaseUrl.replace(/\/$/, '');
  return `${base}/checkout/${encodeURIComponent(sessionId)}`;
}

export async function pingPgBackend(): Promise<boolean> {
  try {
    const base = config.pgBackendBaseUrl.replace(/\/$/, '');
    const response = await fetch(`${base}/api/v1/actuator/health`, {
      method: 'GET',
    });
    return response.ok;
  } catch {
    return false;
  }
}
