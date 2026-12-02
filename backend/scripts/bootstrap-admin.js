import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { env } from "../src/config/env.js";
import { Admin } from "../src/models/Admin.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { UserAccount } from "../src/models/UserAccount.js";
import { inTransaction } from "../src/services/transaction.js";

const emailSchema = z.string().trim().email().max(254);

async function bootstrapAdmin() {
  const parsedEmail = emailSchema.safeParse(env.INITIAL_ADMIN_EMAIL);
  if (!parsedEmail.success || env.INITIAL_ADMIN_PASSWORD.length < 12 || env.INITIAL_ADMIN_PASSWORD.length > 128) {
    throw new Error("Set a valid INITIAL_ADMIN_EMAIL and an INITIAL_ADMIN_PASSWORD of 12-128 characters.");
  }
  if (env.INITIAL_ADMIN_NAME.trim().length < 2 || env.INITIAL_ADMIN_NAME.trim().length > 120) {
    throw new Error("INITIAL_ADMIN_NAME must be 2–120 characters.");
  }
  if (await Admin.exists({})) {
    throw new Error("An admin profile already exists; bootstrap is only for the first admin.");
  }

  const passwordHash = await bcrypt.hash(env.INITIAL_ADMIN_PASSWORD, 12);
  await inTransaction(async (session) => {
    if (await Admin.exists({}).session(session)) {
      throw new Error("An admin profile already exists; bootstrap is only for the first admin.");
    }
    const [account] = await UserAccount.create([{
      email: parsedEmail.data.toLowerCase(),
      phoneE164: null,
      passwordHash,
      role: "admin",
      status: "active",
      passwordChangedAt: new Date(),
      authVersion: 0,
      refreshSessions: [],
    }], { session });
    const [admin] = await Admin.create([{
      userAccountId: account._id,
      displayName: env.INITIAL_ADMIN_NAME.trim(),
      status: "active",
    }], { session });
    await AuditLog.create([{
      actorUserAccountId: account._id,
      actorType: "system",
      action: "admin.initial_bootstrap",
      entityType: "Admin",
      entityId: admin._id,
      changes: [],
      metadata: {},
    }], { session });
  });

  console.log(`Initial admin created: ${parsedEmail.data.toLowerCase()}`);
}

try {
  await connectDatabase();
  await bootstrapAdmin();
} catch (error) {
  console.error(error.message || "Initial admin bootstrap failed.");
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
