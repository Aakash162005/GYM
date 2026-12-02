import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1/smartgym-test";
process.env.JWT_ACCESS_SECRET = "test-access-secret-that-is-never-used-outside-tests";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-that-is-never-used-outside-tests";
process.env.WHATSAPP_ACCESS_TOKEN = "test-meta-token";
process.env.WHATSAPP_PHONE_NUMBER_ID = "test-phone-number-id";
process.env.WHATSAPP_VERIFY_TOKEN = "test-verify-token";
process.env.WHATSAPP_APP_SECRET = "test-app-secret";
process.env.WHATSAPP_GRAPH_API_VERSION = "v23.0";
process.env.WHATSAPP_TEMPLATE_LANGUAGE = "en";
process.env.WHATSAPP_TEMPLATE_REGISTRATION_RECEIVED = "registration_received_test";
process.env.RAZORPAY_WEBHOOK_SECRET = "test-razorpay-webhook-secret";

const [{ default: app }, razorpay, whatsApp, whatsAppWebhooks] = await Promise.all([
  import("../src/app.js"),
  import("../src/services/paymentService.js"),
  import("../src/integrations/whatsappCloudApi.js"),
  import("../src/services/whatsappWebhookService.js"),
]);

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("Meta webhook verification returns the exact challenge and rejects invalid tokens", async () => {
  const valid = await fetch(
    `${baseUrl}/api/v1/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=test-verify-token&hub.challenge=challenge-42`,
  );
  assert.equal(valid.status, 200);
  assert.equal(await valid.text(), "challenge-42");

  const invalid = await fetch(
    `${baseUrl}/api/v1/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=challenge-42`,
  );
  assert.equal(invalid.status, 403);
  assert.equal((await invalid.json()).error.code, "INVALID_WEBHOOK");
});

test("WhatsApp and Razorpay webhook signatures are bound to exact raw bytes", () => {
  const rawBody = Buffer.from('{"event":"test"}');
  const waSignature = createHmac("sha256", process.env.WHATSAPP_APP_SECRET).update(rawBody).digest("hex");
  const razorpaySignature = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");

  assert.doesNotThrow(() => whatsAppWebhooks.verifyWhatsAppSignature(rawBody, `sha256=${waSignature}`));
  assert.throws(
    () => whatsAppWebhooks.verifyWhatsAppSignature(Buffer.from(`${rawBody.toString()} `), `sha256=${waSignature}`),
    { code: "INVALID_SIGNATURE" },
  );
  assert.doesNotThrow(() => razorpay.verifyRazorpayWebhook(rawBody, razorpaySignature));
  assert.throws(() => razorpay.verifyRazorpayWebhook(rawBody, "0".repeat(64)), { code: "INVALID_SIGNATURE" });
});

test("WhatsApp adapter sends a configured template without exposing provider credentials in payload", async () => {
  let request;
  const result = await whatsApp.sendWhatsAppTemplate({
    recipient: "+919876543210",
    templateName: "registration_received_test",
    language: "en",
    parameters: ["Asha", "Monthly Strength"],
  }, {
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 200, json: async () => ({ messages: [{ id: "wamid.test-message" }] }) };
    },
  });

  assert.deepEqual(result, { messageId: "wamid.test-message" });
  assert.match(request.url, /\/v23\.0\/test-phone-number-id\/messages$/);
  assert.equal(request.options.headers.Authorization, "Bearer test-meta-token");
  const body = JSON.parse(request.options.body);
  assert.equal(body.to, "+919876543210");
  assert.deepEqual(body.template.components[0].parameters.map((item) => item.text), ["Asha", "Monthly Strength"]);
  assert.equal(request.options.body.includes("test-meta-token"), false);
});

test("WhatsApp adapter sanitizes provider errors and refuses invalid recipients", async () => {
  await assert.rejects(
    whatsApp.sendWhatsAppTemplate({
      recipient: "+919876543210",
      templateName: "registration_received_test",
      language: "en",
    }, {
      fetchImpl: async () => ({
        ok: false,
        status: 400,
        json: async () => ({ error: { code: 131026, message: "provider detail must not escape" } }),
      }),
    }),
    (error) => {
      assert.equal(error.providerCode, "META_131026");
      assert.equal(error.message.includes("provider detail"), false);
      assert.equal(error.retryable, false);
      return true;
    },
  );

  await assert.rejects(
    whatsApp.sendWhatsAppTemplate({
      recipient: "not-an-e164-number",
      templateName: "registration_received_test",
      language: "en",
    }),
    { providerCode: "INVALID_RECIPIENT" },
  );
});
