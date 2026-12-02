import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const envFilePath = fileURLToPath(new URL("../../.env", import.meta.url));
const dotenvResult = dotenv.config({ path: envFilePath });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_ORIGIN: z.string().min(1).default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  GYM_TIMEZONE: z.string().min(1).default("Asia/Kolkata"),
  GYM_PUBLIC_NAME: z.string().trim().min(1).default("SmartGym"),
  GYM_PUBLIC_DESCRIPTION: z.string().trim().max(1000).default(""),
  GYM_CONTACT_EMAIL: z.string().trim().email().optional().or(z.literal("")).default(""),
  GYM_CONTACT_PHONE: z.string().trim().optional().default(""),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  COOKIE_DOMAIN: z.string().optional().default(""),
  REGISTRATION_ENABLED: z.stringbool().default(true),
  WHATSAPP_POLICY_VERSION: z.string().min(1).default("v1"),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),
  RAZORPAY_CURRENCY: z.literal("INR").default("INR"),
  WHATSAPP_ACCESS_TOKEN: z.string().optional().default(""),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(""),
  WHATSAPP_VERIFY_TOKEN: z.string().optional().default(""),
  WHATSAPP_APP_SECRET: z.string().optional().default(""),
  WHATSAPP_GRAPH_API_VERSION: z.string().regex(/^v\d+\.\d+$/).or(z.literal("")).default(""),
  WHATSAPP_TEMPLATE_LANGUAGE: z.string().regex(/^[a-z]{2}(?:_[A-Z]{2})?$/).default("en"),
  WHATSAPP_TEMPLATE_REGISTRATION_RECEIVED: z.string().optional().default(""),
  WHATSAPP_TEMPLATE_REGISTRATION_APPROVED: z.string().optional().default(""),
  WHATSAPP_TEMPLATE_REGISTRATION_REJECTED: z.string().optional().default(""),
  WHATSAPP_TEMPLATE_PAYMENT_RECEIPT: z.string().optional().default(""),
  INITIAL_ADMIN_EMAIL: z.string().optional().default(""),
  INITIAL_ADMIN_PASSWORD: z.string().optional().default(""),
  INITIAL_ADMIN_NAME: z.string().optional().default(""),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  const issues = result.error.issues.map(({ path, message }) => `${path.join(".")}: ${message}`);
  const missingFileHint = dotenvResult.error?.code === "ENOENT"
    ? "No backend/.env file was found. Run `npm run setup:env` from the backend directory, then set MONGODB_URI."
    : "Check backend/.env and provide the required values.";
  throw new Error(`Invalid backend environment configuration:\n${issues.join("\n")}\n${missingFileHint}`);
}

const value = result.data;
if (
  value.WHATSAPP_ACCESS_TOKEN &&
  (!value.WHATSAPP_PHONE_NUMBER_ID || !value.WHATSAPP_GRAPH_API_VERSION)
) {
  throw new Error("WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_GRAPH_API_VERSION are required when WhatsApp is configured.");
}
const allowedOrigins = value.CLIENT_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);

try {
  new Intl.DateTimeFormat("en", { timeZone: value.GYM_TIMEZONE }).format(new Date());
} catch {
  throw new Error("GYM_TIMEZONE must be a valid IANA timezone.");
}

export const env = Object.freeze({
  ...value,
  allowedOrigins,
  isProduction: value.NODE_ENV === "production",
});
