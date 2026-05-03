import Razorpay from 'razorpay';

export type PaymentGateway = 'RAZORPAY' | 'HDFC';

const HDFC_SANDBOX_BASE_URL = 'https://smartgateway.hdfcuat.bank.in';
const HDFC_PRODUCTION_BASE_URL = 'https://smartgateway.hdfc.bank.in';

export function getSelectedPaymentGateway(override?: string | null): PaymentGateway {
  const fromOverride = (override || '').toUpperCase();
  if (fromOverride === 'RAZORPAY' || fromOverride === 'HDFC') {
    return fromOverride as PaymentGateway;
  }

  const fromEnv = (process.env.PAYMENT_GATEWAY_PROVIDER || 'RAZORPAY').toUpperCase();
  return fromEnv === 'HDFC' ? 'HDFC' : 'RAZORPAY';
}

export function getAppBaseUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
}

export function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set for Razorpay payments');
  }

  return {
    keyId,
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
  };
}

/**
 * HDFC SmartGateway Basic Auth API Integration
 * Using REST API directly instead of SDK to avoid Cloudflare blocking issues
 */
export interface HdfcConfig {
  apiKey: string;
  merchantId: string;
  resellerId: string;
  paymentPageClientId: string;
  baseUrl: string;
}

export interface HdfcSessionRequest {
  order_id: string;
  amount: string;
  customer_id: string;
  customer_email?: string;
  customer_phone?: string;
  payment_page_client_id: string;
  action: 'paymentPage';
  return_url: string;
  currency?: string;
}

export interface HdfcSessionResponse {
  status: string;
  order_id: string;
  payment_links?: {
    web?: string;
    mobile?: string;
  };
  sdk_payload?: any;
}

export interface HdfcOrderStatusResponse {
  order_id: string;
  status: string;
  amount?: string | number;
  currency?: string;
  txn_id?: string;
  txn_amount?: string | number;
  date_created?: string;
  [key: string]: unknown;
}

export function getHdfcClient(): HdfcConfig {
  const apiKey = process.env.HDFC_API_KEY;
  const merchantId = process.env.HDFC_MERCHANT_ID;
  const resellerId = process.env.HDFC_RESELLER_ID || 'hdfc_reseller';
  const paymentPageClientId = process.env.HDFC_PAYMENT_PAGE_CLIENT_ID || 'hdfcmaster';
  const baseUrl =
    process.env.HDFC_BASE_URL ||
    process.env.HDFC_SANDBOX_BASE_URL ||
    HDFC_SANDBOX_BASE_URL;

  if (!apiKey || !merchantId) {
    throw new Error('Missing HDFC gateway credentials. Required: HDFC_API_KEY, HDFC_MERCHANT_ID');
  }

  return {
    apiKey,
    merchantId,
    resellerId,
    paymentPageClientId,
    baseUrl,
  };
}

export function getHdfcAuthHeaders(config: HdfcConfig, customerId: string = '') {
  // Basic Auth: Base64 encode the API key
  const authToken = Buffer.from(config.apiKey).toString('base64');
  
  return {
    'Authorization': `Basic ${authToken}`,
    'x-merchantid': config.merchantId,
    'x-customerid': customerId,
    'x-resellerid': config.resellerId,
    'Content-Type': 'application/json',
  };
}

export async function createHdfcSession(
  config: HdfcConfig,
  sessionData: HdfcSessionRequest
): Promise<HdfcSessionResponse> {
  const url = `${config.baseUrl}/session`;
  const headers = getHdfcAuthHeaders(config, sessionData.customer_id);

  console.log('[HDFC] Creating session:', { url, order_id: sessionData.order_id });

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(sessionData),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[HDFC] Session creation failed:', response.status, errorText);
    throw new Error(`HDFC session creation failed: ${response.status} - ${errorText.slice(0, 200)}`);
  }

  const data = await response.json();
  console.log('[HDFC] Session created:', data.order_id);
  return data;
}

export async function getHdfcOrderStatus(
  config: HdfcConfig,
  orderId: string
): Promise<HdfcOrderStatusResponse> {
  const url = `${config.baseUrl}/orders/${orderId}`;
  const headers = getHdfcAuthHeaders(config);

  console.log('[HDFC] Fetching order status:', { url, orderId });

  const response = await fetch(url, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[HDFC] Order status fetch failed:', response.status, errorText);
    throw new Error(`HDFC order status fetch failed: ${response.status}`);
  }

  const data = await response.json();
  console.log('[HDFC] Order status:', data.order_id, data.status);
  return data;
}
