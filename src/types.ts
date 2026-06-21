export type Network = 'MTN' | 'AIRTEL' | 'GLO' | '9MOBILE';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED';
export type FulfillmentStatus = 'PENDING' | 'FULFILLED' | 'FAILED';

export interface BillOrder {
  orderId: string;
  sessionId: string | null;
  transactionReference: string | null;
  vertical: 'VTU';
  phone: string;
  network: Network;
  amount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  vendResponse?: unknown;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBillOrderBody {
  phone: string;
  network: Network;
  amount: number;
}

export interface PgApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errorCode?: string;
}

export interface PaymentSessionData {
  sessionId: string;
  amount: number;
  currency: string;
  description: string;
  status: string;
  returnUrl?: string;
  cancelUrl?: string;
}

export interface SecurepayApiResponse {
  status: boolean;
  message?: string;
  data?: unknown;
}
