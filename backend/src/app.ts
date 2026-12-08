import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { authRouter } from "./modules/auth/auth.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { portalRouter } from "./modules/student-portal/portal.routes";
import { apiLimiter } from "./middleware/rateLimit";
import swaggerUi from "swagger-ui-express";
import { openApiSpec } from "./docs/openapi";

export const app = express();

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get("/api/docs.json", (_req, res) => res.json(openApiSpec));

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api", apiLimiter);
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);


app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/student", portalRouter);


app.use(notFound);
app.use(errorHandler);