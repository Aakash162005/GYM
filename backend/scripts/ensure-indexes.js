import mongoose from "mongoose";
import "../src/models/Admin.js";
import "../src/models/AuditLog.js";
import "../src/models/Member.js";
import "../src/models/Membership.js";
import "../src/models/MembershipPlan.js";
import "../src/models/Notification.js";
import "../src/models/Payment.js";
import "../src/models/Registration.js";
import "../src/models/UserAccount.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";

try {
  await connectDatabase();
  for (const name of mongoose.modelNames()) {
    await mongoose.model(name).createIndexes();
    console.log(`Indexes ensured for ${name}.`);
  }
} finally {
  await disconnectDatabase();
}
