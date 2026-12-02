import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const backendDirectory = fileURLToPath(new URL("../", import.meta.url));
const envPath = fileURLToPath(new URL("../.env", import.meta.url));
const templatePath = fileURLToPath(new URL("../.env.example", import.meta.url));

if (existsSync(envPath)) {
  console.error("backend/.env already exists; refusing to overwrite local configuration.");
  process.exitCode = 1;
} else {
  const contents = readFileSync(templatePath, "utf8")
    .replace(/^MONGODB_URI=.*$/m, "MONGODB_URI=mongodb://127.0.0.1:27017/smartgym")
    .replace(/^JWT_ACCESS_SECRET=.*$/m, `JWT_ACCESS_SECRET=${randomBytes(48).toString("base64url")}`)
    .replace(/^JWT_REFRESH_SECRET=.*$/m, `JWT_REFRESH_SECRET=${randomBytes(48).toString("base64url")}`);
  writeFileSync(envPath, contents, { flag: "wx", mode: 0o600 });
  console.log(`Created ${backendDirectory}\\.env with fresh development-only JWT secrets.`);
  console.log("The MongoDB URI targets a local MongoDB instance; set MONGODB_URI to a rotated Atlas URI if using Atlas.");
  console.log("Razorpay and WhatsApp remain disabled until their server-side credentials are configured.");
}
