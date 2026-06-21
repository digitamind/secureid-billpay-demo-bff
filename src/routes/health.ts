import { Router } from 'express';
import { config, isPlaceholderCredentials } from '../config.js';
import { pingPgBackend } from '../clients/pgBackendClient.js';
import { getWalletBalance } from '../clients/securepayClient.js';
import { orderStore } from '../store/orderStore.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const pgBackendUp = await pingPgBackend();
  let securepayReachable: boolean | null = null;

  if (!isPlaceholderCredentials()) {
    try {
      const balance = await getWalletBalance();
      securepayReachable = balance.httpStatus < 500;
    } catch {
      securepayReachable = false;
    }
  }

  res.json({
    status: 'ok',
    pgBackendUp,
    securepayReachable,
    placeholderCredentials: isPlaceholderCredentials(),
    orderCount: orderStore.list().length,
    config: {
      pgBackendBaseUrl: config.pgBackendBaseUrl,
      checkoutBaseUrl: config.checkoutBaseUrl,
      demoReturnUrl: config.demoReturnUrl,
    },
  });
});
