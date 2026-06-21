import { config } from '../config.js';
import type { Network, SecurepayApiResponse } from '../types.js';

async function securepayFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<SecurepayApiResponse & { httpStatus: number }> {
  const url = `${config.securepayBaseUrl.replace(/\/$/, '')}${path}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${config.securepayJwt}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  let body: SecurepayApiResponse = { status: false };
  try {
    body = (await response.json()) as SecurepayApiResponse;
  } catch {
    body = { status: false, message: `Non-JSON response (${response.status})` };
  }

  return { ...body, httpStatus: response.status };
}

export async function vendVtu(input: {
  orderId: string;
  phone: string;
  network: Network;
  amount: number;
}): Promise<SecurepayApiResponse & { httpStatus: number }> {
  return securepayFetch('/api/vtu/vend', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function requeryTransaction(
  orderId: string,
): Promise<SecurepayApiResponse & { httpStatus: number }> {
  return securepayFetch(
    `/api/transactions/${encodeURIComponent(orderId)}/requery`,
  );
}

export async function getWalletBalance(): Promise<
  SecurepayApiResponse & { httpStatus: number }
> {
  return securepayFetch('/api/account/balance');
}
