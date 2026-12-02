import { env } from "../config/env.js";
import { unavailable } from "../utils/errors.js";

const templates = Object.freeze({
  registration_received: env.WHATSAPP_TEMPLATE_REGISTRATION_RECEIVED,
  registration_approved: env.WHATSAPP_TEMPLATE_REGISTRATION_APPROVED,
  registration_rejected: env.WHATSAPP_TEMPLATE_REGISTRATION_REJECTED,
  payment_receipt: env.WHATSAPP_TEMPLATE_PAYMENT_RECEIPT,
});

export class WhatsAppApiError extends Error {
  constructor(status, providerCode, retryable) {
    super("Meta WhatsApp Cloud API request failed.");
    this.name = "WhatsAppApiError";
    this.status = status;
    this.providerCode = providerCode;
    this.retryable = retryable;
  }
}

export function isWhatsAppConfigured() {
  return Boolean(
    env.WHATSAPP_ACCESS_TOKEN &&
    env.WHATSAPP_PHONE_NUMBER_ID &&
    env.WHATSAPP_GRAPH_API_VERSION,
  );
}

export function templateForEvent(eventType) {
  return templates[eventType] || "";
}

export async function sendWhatsAppTemplate(
  { recipient, templateName, language, parameters = [] },
  { fetchImpl = fetch } = {},
) {
  if (!isWhatsAppConfigured()) throw unavailable("WhatsApp Cloud API is not configured.");
  if (!templateName) throw unavailable("The approved WhatsApp template is not configured.");
  if (!/^\+[1-9]\d{7,14}$/.test(recipient)) {
    throw new WhatsAppApiError(400, "INVALID_RECIPIENT", false);
  }

  const template = {
    name: templateName,
    language: { code: language },
  };
  if (parameters.length) {
    template.components = [{
      type: "body",
      parameters: parameters.map((text) => ({ type: "text", text })),
    }];
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    let response;
    try {
      response = await fetchImpl(
        `https://graph.facebook.com/${env.WHATSAPP_GRAPH_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: recipient,
            type: "template",
            template,
          }),
          signal: controller.signal,
        },
      );
    } catch {
      throw new WhatsAppApiError(0, "META_NETWORK_ERROR", true);
    }

    let body;
    try {
      body = await response.json();
    } catch {
      throw new WhatsAppApiError(response.status, "META_INVALID_RESPONSE", response.status >= 500);
    }
    if (!response.ok) {
      const code = Number.isInteger(body?.error?.code) ? `META_${body.error.code}` : `META_HTTP_${response.status}`;
      throw new WhatsAppApiError(response.status, code, response.status === 429 || response.status >= 500);
    }

    const messageId = body?.messages?.[0]?.id;
    if (typeof messageId !== "string" || !messageId) {
      throw new WhatsAppApiError(response.status, "META_INVALID_RESPONSE", false);
    }
    return { messageId };
  } finally {
    clearTimeout(timeout);
  }
}
