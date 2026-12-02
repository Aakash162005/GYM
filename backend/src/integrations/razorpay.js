import Razorpay from "razorpay";
import { env } from "../config/env.js";
import { unavailable } from "../utils/errors.js";

let client;

export function getRazorpayClient() {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw unavailable("Razorpay credentials are not configured.");
  }
  if (!client) {
    client = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return client;
}

export async function createProviderOrder({ amountPaise, currency, receipt, notes }) {
  try {
    return await getRazorpayClient().orders.create({
      amount: amountPaise,
      currency,
      receipt,
      notes,
    });
  } catch {
    throw unavailable("Razorpay could not create a payment order.");
  }
}

export async function createProviderRefund(providerPaymentId, amountPaise, receipt) {
  try {
    return await getRazorpayClient().payments.refund(providerPaymentId, {
      amount: amountPaise,
      receipt,
      speed: "normal",
    });
  } catch {
    throw unavailable("Razorpay could not initiate the refund.");
  }
}
