import mongoose from "mongoose";
import { AppError } from "../utils/errors.js";

export async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    }, {
      readPreference: "primary",
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
    });
    return result;
  } catch (error) {
    if (/replica set|transaction numbers are only allowed|does not support transactions/i.test(error.message || "")) {
      throw new AppError(503, "DEPENDENCY_UNAVAILABLE", "MongoDB transactions require a replica set.");
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
