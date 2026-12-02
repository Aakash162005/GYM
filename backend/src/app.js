import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { isReplicaSetAvailable } from "./config/database.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestContext } from "./middleware/requestContext.js";
import { AppError } from "./utils/errors.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import memberRoutes from "./routes/memberRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new AppError(403, "FORBIDDEN", "Origin is not allowed."));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowedHeaders: ["Authorization", "Content-Type", "Idempotency-Key", "X-CSRF-Token", "X-Request-Id"],
  exposedHeaders: ["X-Request-Id", "Retry-After"],
}));
app.use(requestContext);

app.get("/health", (req, res) => {
  const ready = isReplicaSetAvailable();
  res.status(ready ? 200 : 503).json({
    status: ready ? "ok" : "unavailable",
    requestId: req.requestId,
  });
});

app.use("/api/v1/webhooks", express.raw({ type: "application/json", limit: "256kb" }), webhookRoutes);
app.use(express.json({ limit: "32kb", strict: true }));
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/public", publicRoutes);
app.use("/api/v1/registrations", registrationRoutes);
app.use("/api/v1/member", memberRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/payments", paymentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
