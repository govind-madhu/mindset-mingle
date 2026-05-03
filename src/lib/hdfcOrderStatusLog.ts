type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function pickText(...values: unknown[]) {
  for (const value of values) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text) return text;
  }

  return null;
}

function pickValue(...values: unknown[]) {
  for (const value of values) {
    if (value !== undefined) return value;
  }

  return null;
}

export interface BuildHdfcGatewayResponseSnapshotOptions {
  source: string;
  orderId?: string | null;
  txnId?: string | null;
  status?: string | null;
  amount?: unknown;
  eventName?: string | null;
  callbackParams?: JsonObject | null;
  rawPayload?: JsonObject | null;
  statusCandidates?: JsonObject | null;
  signatureVerified?: boolean | null;
  orderStatusResponse?: JsonObject | null;
  existingGatewayResponse?: unknown;
}

export function buildHdfcGatewayResponseSnapshot({
  source,
  orderId,
  txnId,
  status,
  amount,
  eventName,
  callbackParams,
  rawPayload,
  statusCandidates,
  signatureVerified,
  orderStatusResponse,
  existingGatewayResponse,
}: BuildHdfcGatewayResponseSnapshotOptions): JsonObject {
  const existing = isJsonObject(existingGatewayResponse) ? existingGatewayResponse : {};
  const existingOrderStatusLog = extractHdfcOrderStatusLog(existingGatewayResponse);
  const nextOrderStatusLog = isJsonObject(orderStatusResponse) ? orderStatusResponse : existingOrderStatusLog;

  return {
    ...existing,
    source,
    orderId: pickText(orderId, existing.orderId, nextOrderStatusLog?.order_id),
    txnId: pickText(txnId, existing.txnId, nextOrderStatusLog?.txn_id),
    status: pickText(status, nextOrderStatusLog?.status, existing.status),
    amount: pickValue(amount, nextOrderStatusLog?.amount, existing.amount),
    eventName: pickText(eventName, existing.eventName),
    callbackParams: callbackParams ?? (isJsonObject(existing.callbackParams) ? existing.callbackParams : null),
    rawPayload: rawPayload ?? (isJsonObject(existing.rawPayload) ? existing.rawPayload : null),
    statusCandidates: statusCandidates ?? (isJsonObject(existing.statusCandidates) ? existing.statusCandidates : null),
    signatureVerified:
      signatureVerified ??
      (typeof existing.signatureVerified === 'boolean' ? existing.signatureVerified : null),
    orderStatusResponse: nextOrderStatusLog,
    rawResponse: nextOrderStatusLog,
    capturedAt: new Date().toISOString(),
  };
}

export function extractHdfcOrderStatusLog(gatewayResponse: unknown): JsonObject | null {
  if (isJsonObject(gatewayResponse)) {
    if (isJsonObject((gatewayResponse as any).orderStatusResponse)) {
      return (gatewayResponse as any).orderStatusResponse;
    }

    if (isJsonObject((gatewayResponse as any).rawResponse)) {
      return (gatewayResponse as any).rawResponse;
    }
  }

  if (isJsonObject(gatewayResponse)) {
    const hasOrderShape =
      'order_id' in gatewayResponse ||
      'orderId' in gatewayResponse ||
      'status' in gatewayResponse ||
      'txn_id' in gatewayResponse;

    if (hasOrderShape) {
      return gatewayResponse;
    }
  }

  return null;
}