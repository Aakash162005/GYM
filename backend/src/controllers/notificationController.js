import * as notificationService from "../services/whatsappNotificationService.js";
import * as webhookService from "../services/whatsappWebhookService.js";

export async function listAdmin(req, res) {
  res.json(await notificationService.listNotifications(req.validated.query));
}

export async function retry(req, res) {
  const data = await notificationService.retryNotification(
    req.validated.params.notificationId,
    req.validated.body,
    req.auth.accountId,
    req.idempotencyKey,
    req.requestId,
  );
  res.status(202).json({ data });
}

export function verifyWhatsApp(req, res, next) {
  try {
    const challenge = webhookService.verifyWhatsAppChallenge(req.query);
    res.type("text/plain").status(200).send(challenge);
  } catch (error) {
    next(error);
  }
}

export async function whatsappWebhook(req, res) {
  const result = await webhookService.processWhatsAppWebhook(
    req.body,
    req.get("X-Hub-Signature-256"),
    req.requestId,
  );
  res.status(200).json(result);
}
