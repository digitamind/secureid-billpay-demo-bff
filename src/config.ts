import dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5174',
  pgBackendBaseUrl: required('PG_BACKEND_BASE_URL', 'http://localhost:16767'),
  pgBackendAccessId: process.env.PG_BACKEND_ACCESS_ID ?? 'your-access-id-here',
  pgBackendSecretKey: process.env.PG_BACKEND_SECRET_KEY ?? 'your-secret-key-here',
  securepayBaseUrl: required(
    'SECUREPAY_BASE_URL',
    'https://bill-payment-api-dev.getsecurepay.ai',
  ),
  securepayJwt: process.env.SECUREPAY_JWT ?? 'your-securepay-jwt-here',
  checkoutBaseUrl: required('CHECKOUT_BASE_URL', 'http://localhost:5173'),
  demoReturnUrl: required('DEMO_RETURN_URL', 'http://localhost:5174/payment/return'),
  demoCancelUrl: required('DEMO_CANCEL_URL', 'http://localhost:5174/payment/cancel'),
  defaultCurrency: process.env.DEFAULT_CURRENCY ?? 'NGN',
};

export function isPlaceholderCredentials(): boolean {
  return (
    config.pgBackendAccessId.includes('your-access-id') ||
    config.pgBackendSecretKey.includes('your-secret-key') ||
    config.securepayJwt.includes('your-securepay-jwt')
  );
}
