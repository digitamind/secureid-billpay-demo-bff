import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import {
  buildCheckoutUrl,
  createPaymentSession,
  getPaymentSession,
} from '../clients/pgBackendClient.js';
import { requeryTransaction, vendVtu } from '../clients/securepayClient.js';
import { orderStore } from '../store/orderStore.js';
import type { BillOrder, CreateBillOrderBody, Network } from '../types.js';

const NETWORKS: Network[] = ['MTN', 'AIRTEL', 'GLO', '9MOBILE'];

function isNetwork(value: string): value is Network {
  return NETWORKS.includes(value as Network);
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, '').trim();
}

function buildDescription(phone: string, network: Network, amount: number): string {
  return `${network} airtime ₦${amount} for ${phone}`;
}

function appendOrderId(baseUrl: string, orderId: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set('orderId', orderId);
  return url.toString();
}

const PAID_STATUSES = new Set(['AUTHORIZED', 'CAPTURED']);

export const billOrdersRouter = Router();

billOrdersRouter.post('/', async (req, res) => {
  try {
    const body = req.body as CreateBillOrderBody;
    const phone = normalizePhone(body.phone ?? '');
    const network = body.network;
    const amount = Number(body.amount);

    if (!phone || phone.length < 10) {
      res.status(400).json({ success: false, message: 'Valid phone number is required' });
      return;
    }
    if (!network || !isNetwork(network)) {
      res.status(400).json({ success: false, message: 'Invalid network' });
      return;
    }
    if (!Number.isFinite(amount) || amount < 50) {
      res.status(400).json({ success: false, message: 'Amount must be at least ₦50' });
      return;
    }

    const orderId = uuidv4();
    const now = new Date().toISOString();
    const order: BillOrder = {
      orderId,
      sessionId: null,
      transactionReference: null,
      vertical: 'VTU',
      phone,
      network,
      amount,
      currency: config.defaultCurrency,
      paymentStatus: 'PENDING',
      fulfillmentStatus: 'PENDING',
      createdAt: now,
      updatedAt: now,
    };
    orderStore.save(order);

    const description = buildDescription(phone, network, amount);
    const session = await createPaymentSession({
      amount,
      currency: config.defaultCurrency,
      description,
      returnUrl: appendOrderId(config.demoReturnUrl, orderId),
      cancelUrl: appendOrderId(config.demoCancelUrl, orderId),
      idempotencyKey: orderId,
    });

    const checkoutUrl = buildCheckoutUrl(session.sessionId);
    orderStore.update(orderId, { sessionId: session.sessionId });

    res.status(201).json({
      success: true,
      data: {
        orderId,
        sessionId: session.sessionId,
        checkoutUrl,
        amount,
        currency: config.defaultCurrency,
        description,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create bill order';
    res.status(502).json({ success: false, message });
  }
});

billOrdersRouter.get('/:orderId', (req, res) => {
  const order = orderStore.get(req.params.orderId);
  if (!order) {
    res.status(404).json({ success: false, message: 'Order not found' });
    return;
  }
  res.json({ success: true, data: order });
});

billOrdersRouter.post('/:orderId/fulfill', async (req, res) => {
  try {
    const { orderId } = req.params;
    const sessionId =
      (req.body?.sessionId as string | undefined) ??
      (req.query.sessionId as string | undefined);

    const order = orderStore.get(orderId);
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (order.fulfillmentStatus === 'FULFILLED') {
      res.json({
        success: true,
        data: {
          order,
          message: 'Airtime already delivered for this order',
        },
      });
      return;
    }

    const effectiveSessionId = sessionId ?? order.sessionId;
    if (!effectiveSessionId) {
      res.status(400).json({ success: false, message: 'sessionId is required' });
      return;
    }

    const session = await getPaymentSession(effectiveSessionId);
    if (!PAID_STATUSES.has(session.status)) {
      orderStore.update(orderId, { paymentStatus: 'PENDING' });
      res.status(402).json({
        success: false,
        message: `Payment not completed (session status: ${session.status})`,
      });
      return;
    }

    orderStore.update(orderId, {
      sessionId: effectiveSessionId,
      paymentStatus: 'PAID',
    });

    let vendResult = await vendVtu({
      orderId,
      phone: order.phone,
      network: order.network,
      amount: order.amount,
    });

    if (!vendResult.status && vendResult.httpStatus >= 500) {
      vendResult = await requeryTransaction(orderId);
    }

    if (!vendResult.status) {
      const updated = orderStore.update(orderId, {
        fulfillmentStatus: 'FAILED',
        errorMessage: vendResult.message ?? 'Vend failed',
        vendResponse: vendResult.data,
      });
      res.status(502).json({
        success: false,
        message: vendResult.message ?? 'Bill payment vend failed',
        data: { order: updated, paymentCompleted: true },
      });
      return;
    }

    const fulfilled = orderStore.update(orderId, {
      fulfillmentStatus: 'FULFILLED',
      vendResponse: vendResult.data,
      errorMessage: undefined,
    });

    res.json({
      success: true,
      data: {
        order: fulfilled,
        message: `₦${order.amount} ${order.network} airtime sent to ${order.phone}`,
        vend: vendResult.data,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Fulfillment failed';
    res.status(502).json({ success: false, message });
  }
});
