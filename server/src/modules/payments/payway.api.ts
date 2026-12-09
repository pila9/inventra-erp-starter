import { createHmac } from "node:crypto";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { isRecord } from "../../lib/validation.js";

// Field names, order and signing follow https://developer.payway.com.kh (QR API and Check transaction).

export const qrLifetimeMinutes = 15;

const unavailable = () => new HttpError(502, "ABA PayWay is not answering. Try again, or contact the shop.");

function settings() {
  if (!config.payway) throw new HttpError(400, "ABA PayWay is not set up.");
  return config.payway;
}

/** UTC as YYYYMMDDHHmmss. */
const requestTime = () => new Date().toISOString().replace(/\D/g, "").slice(0, 14);

const sign = (values: (string | number)[], apiKey: string) =>
  createHmac("sha512", apiKey).update(values.join("")).digest("base64");

async function post(path: string, body: Record<string, string | number>): Promise<Record<string, unknown>> {
  try {
    const response = await fetch(`${settings().baseUrl}/api/payment-gateway/v1/payments/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data: unknown = await response.json();
    if (isRecord(data)) return data;
    throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    console.error("PayWay request failed:", path, error instanceof Error ? error.message : error);
    throw unavailable();
  }
}

const statusOf = (data: Record<string, unknown>) => (isRecord(data.status) ? data.status : {});

export async function createQr(tranId: string, amount: number) {
  const { merchantId, apiKey } = settings();
  const fields = {
    req_time: requestTime(),
    merchant_id: merchantId,
    tran_id: tranId,
    amount: amount.toFixed(2),
    payment_option: "abapay_khqr",
    currency: "USD",
    lifetime: qrLifetimeMinutes,
    qr_image_template: "template3_color",
  };
  const hash = sign(
    // PayWay's order. The optional fields in between are not sent, so they add nothing.
    [
      fields.req_time,
      fields.merchant_id,
      fields.tran_id,
      fields.amount,
      fields.payment_option,
      fields.currency,
      fields.lifetime,
      fields.qr_image_template,
    ],
    apiKey,
  );
  const data = await post("generate-qr", { ...fields, hash });
  const { qrImage, abapay_deeplink: deeplink } = data;
  if (typeof qrImage !== "string" || !qrImage.startsWith("data:image/")) {
    const { code, message } = statusOf(data);
    console.error("PayWay refused the QR request:", code, message);
    throw unavailable();
  }
  return { qrImage, deeplink: typeof deeplink === "string" ? deeplink : "" };
}

/** What PayWay says about a transaction. `paid` is null until it is approved. */
export async function checkTransaction(tranId: string) {
  const { merchantId, apiKey } = settings();
  const reqTime = requestTime();
  const data = await post("check-transaction-2", {
    req_time: reqTime,
    merchant_id: merchantId,
    tran_id: tranId,
    hash: sign([reqTime, merchantId, tranId], apiKey),
  });
  const details = isRecord(data.data) ? data.data : {};
  if (details.payment_status !== "APPROVED") return { paid: null };
  return {
    paid: {
      amount: Number(details.total_amount),
      currency: String(details.payment_currency),
      approval: String(details.apv ?? ""),
    },
  };
}
