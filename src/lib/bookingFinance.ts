export const DEFAULT_PLATFORM_COMMISSION_PERCENT = 20;
export const DEFAULT_LOCATION_HEAD_COMMISSION_PERCENT = 20;

export interface BookingFinanceInput {
  grossBookingValue: number;
  hostPlatformCommissionPercent?: unknown;
  hasLocationHead?: boolean;
  locationHeadCommissionPercent?: unknown;
  paymentGatewayFee?: unknown;
  platformFundedDiscount?: unknown;
  refundAdjustment?: unknown;
}

export interface BookingFinanceBreakdown {
  grossBookingValue: number;
  hostPayoutRate: number;
  hostPayoutAmount: number;
  platformCommissionRate: number;
  platformGrossCommission: number;
  paymentGatewayFee: number;
  platformFundedDiscount: number;
  refundAdjustment: number;
  totalDeductions: number;
  commissionableNetRevenue: number;
  locationHeadCommissionRate: number;
  locationHeadCommissionAmount: number;
  mimiRetainedAmount: number;
}

export function toMoney(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toFiniteNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function clampPercent(value: unknown, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.max(0, Math.min(100, parsed));
}

export function calculateBookingFinance(input: BookingFinanceInput): BookingFinanceBreakdown {
  const grossBookingValue = Math.max(0, toFiniteNumber(input.grossBookingValue));
  const platformCommissionRate = clampPercent(
    input.hostPlatformCommissionPercent,
    DEFAULT_PLATFORM_COMMISSION_PERCENT
  );
  const hostPayoutRate = Math.max(0, 100 - platformCommissionRate);
  const hostPayoutAmount = toMoney((grossBookingValue * hostPayoutRate) / 100);
  const platformGrossCommission = toMoney(grossBookingValue - hostPayoutAmount);

  const paymentGatewayFee = Math.max(0, toFiniteNumber(input.paymentGatewayFee));
  const platformFundedDiscount = Math.max(0, toFiniteNumber(input.platformFundedDiscount));
  const refundAdjustment = Math.max(0, toFiniteNumber(input.refundAdjustment));
  const totalDeductions = toMoney(paymentGatewayFee + platformFundedDiscount + refundAdjustment);
  const commissionableNetRevenue = toMoney(Math.max(0, platformGrossCommission - totalDeductions));

  const locationHeadCommissionRate = input.hasLocationHead
    ? clampPercent(input.locationHeadCommissionPercent, DEFAULT_LOCATION_HEAD_COMMISSION_PERCENT)
    : 0;
  const locationHeadCommissionAmount = toMoney(
    (commissionableNetRevenue * locationHeadCommissionRate) / 100
  );
  const mimiRetainedAmount = toMoney(
    Math.max(0, commissionableNetRevenue - locationHeadCommissionAmount)
  );

  return {
    grossBookingValue: toMoney(grossBookingValue),
    hostPayoutRate,
    hostPayoutAmount,
    platformCommissionRate,
    platformGrossCommission,
    paymentGatewayFee: toMoney(paymentGatewayFee),
    platformFundedDiscount: toMoney(platformFundedDiscount),
    refundAdjustment: toMoney(refundAdjustment),
    totalDeductions,
    commissionableNetRevenue,
    locationHeadCommissionRate,
    locationHeadCommissionAmount,
    mimiRetainedAmount,
  };
}

export function extractPaymentGatewayFee(gatewayResponse: unknown): number {
  const exactFeeKeys = new Set([
    'fee',
    'fees',
    'gatewayfee',
    'gateway_fee',
    'gatewayfees',
    'gateway_fees',
    'feeamount',
    'fee_amount',
    'paymentgatewayfee',
    'payment_gateway_fee',
  ]);

  const visit = (value: unknown, depth: number): number | null => {
    if (!value || depth > 4) return null;

    if (Array.isArray(value)) {
      for (const item of value) {
        const found = visit(item, depth + 1);
        if (found !== null) return found;
      }
      return null;
    }

    if (typeof value !== 'object') return null;

    for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
      const normalizedKey = key.replace(/[^a-zA-Z_]/g, '').toLowerCase();
      if (exactFeeKeys.has(normalizedKey)) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }

      const found = visit(raw, depth + 1);
      if (found !== null) return found;
    }

    return null;
  };

  return toMoney(visit(gatewayResponse, 0) ?? 0);
}

export function isPaidPaymentStatus(status: unknown) {
  const normalized = String(status || '').trim().toUpperCase();
  return ['PAID', 'PAID_ADVANCE', 'PARTIALLY_PAID', 'CHARGED', 'CAPTURED'].includes(normalized);
}

export function isRefundedPayment(status: unknown, refunded?: boolean | null) {
  const normalized = String(status || '').trim().toUpperCase();
  return Boolean(refunded) || normalized === 'REFUNDED' || normalized === 'FULLY_REFUNDED';
}
