import fs from 'fs';
import path from 'path';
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

function resolveKeyPath(filePath: string) {
  if (path.isAbsolute(filePath)) return filePath;
  return path.join(process.cwd(), filePath);
}

function normalizeKeyValue(value: string) {
  return value.replace(/\\n/g, '\n').trim();
}

function getKeyContentFromEnvOrFile(rawValue: string | undefined, filePath: string | undefined) {
  if (rawValue && rawValue.trim()) {
    return Buffer.from(normalizeKeyValue(rawValue));
  }

  if (filePath && filePath.trim()) {
    const resolvedPath = resolveKeyPath(filePath);
    return fs.readFileSync(resolvedPath);
  }

  return null;
}

export function getHdfcClient() {
  const merchantId = process.env.HDFC_MERCHANT_ID;
  const keyId = process.env.HDFC_KEY_UUID;
  const paymentPageClientId = process.env.HDFC_PAYMENT_PAGE_CLIENT_ID;
  const publicKeyValue = process.env.HDFC_PUBLIC_KEY;
  const privateKeyValue = process.env.HDFC_PRIVATE_KEY;
  const publicKeyPath = process.env.HDFC_PUBLIC_KEY_PATH;
  const privateKeyPath = process.env.HDFC_PRIVATE_KEY_PATH;
  const baseUrl =
    process.env.HDFC_BASE_URL ||
    process.env.HDFC_SANDBOX_BASE_URL ||
    process.env.HDFC_PRODUCTION_BASE_URL ||
    HDFC_SANDBOX_BASE_URL;

  if (baseUrl !== HDFC_SANDBOX_BASE_URL && baseUrl !== HDFC_PRODUCTION_BASE_URL) {
    // keep this non-blocking; custom URL may be used by gateway setup
    console.warn('[paymentGateway] Using custom HDFC base URL:', baseUrl);
  }

  if (!merchantId || !keyId || !paymentPageClientId) {
    throw new Error('Missing HDFC gateway env vars. Required: HDFC_MERCHANT_ID, HDFC_KEY_UUID, HDFC_PAYMENT_PAGE_CLIENT_ID');
  }

  const publicKey = getKeyContentFromEnvOrFile(publicKeyValue, publicKeyPath);
  const privateKey = getKeyContentFromEnvOrFile(privateKeyValue, privateKeyPath);

  if (!publicKey || !privateKey) {
    throw new Error('Missing HDFC key material. Set either HDFC_PUBLIC_KEY and HDFC_PRIVATE_KEY, or HDFC_PUBLIC_KEY_PATH and HDFC_PRIVATE_KEY_PATH');
  }

  const { Juspay } = require('expresscheckout-nodejs') as {
    Juspay: any;
  };

  // Serverless runtimes (like Vercel) do not allow creating local log directories.
  // SDK defaults to a file logger at logs/juspay-sdk.log, so force silent logger.
  if (Juspay?.silentLogger) {
    Juspay.customLogger = () => Juspay.silentLogger;
  }

  const client = new Juspay({
    merchantId,
    baseUrl,
    jweAuth: {
      keyId,
      publicKey,
      privateKey,
    },
    loggingLevel: 'NONE', // Disable logging to avoid filesystem writes in Cloud Run
    loggingDirectory: '/tmp', // Use /tmp for logs if needed (writable in Cloud Run)
  });

  return {
    client,
    paymentPageClientId,
    baseUrl,
  };
}
