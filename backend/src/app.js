import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { authConfig } from './utils/authToken.js';
import * as defaultUserRepository from './repositories/userRepository.js';
import { requireAuth } from './middleware/requireAuth.js';
import cors from "cors";
import express from "express";
import { createAvailabilityController } from "./controllers/availabilityController.js";
import { createBookingController } from "./controllers/bookingController.js";
import { createSampleBookingRepository } from "./repositories/sampleBookingRepository.js";
import { createAvailabilityRouter } from "./routes/availabilityRouter.js";
import { createBookingRouter } from "./routes/bookingRouter.js";
import { createHealthRouter } from "./routes/healthRouter.js";
import { createAvailabilityService } from "./services/availabilityService.js";
import { createBookingService } from "./services/bookingService.js";
import authRouter from "./routes/authRouter.js";
export function createApp({
  repository = createSampleBookingRepository(),
  userRepository = defaultUserRepository,
  auth = authConfig(),
} = {}) {
  const app = express();
  app.locals.auth = auth;
  app.locals.userRepository = userRepository;
  app.locals.loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true,
    standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: { code: 'LOGIN_RATE_LIMIT', message: '尝试次数过多，请稍后再试。' } },
  });
  // Only enable proxy trust when deployment topology explicitly requires it.
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

  // App 是组合入口：repository → service → controller → router。
  const availabilityService = createAvailabilityService({ repository });
  const availabilityController = createAvailabilityController({
    availabilityService,
  });
  const availabilityRouter = createAvailabilityRouter({
    availabilityController,
  });
  const bookingService = createBookingService({ repository });
  const bookingController = createBookingController({ bookingService });
  const bookingRouter = createBookingRouter({ bookingController });

  app.disable("x-powered-by");
  const allowedOrigins = (process.env.FRONTEND_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173,http://127.0.0.1:5173"))
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      credentials: true,
      origin(origin, callback) {
        // 无 Origin 的本机工具请求可以通过；未配置时保持本地开发兼容。
        if (
          !origin ||
          allowedOrigins.includes(origin)
        ) {
          return callback(null, true);
        }
        const error = new Error("该网站来源不允许访问 API。");
        error.status = 403;
        error.code = "CORS_ORIGIN_DENIED";
        return callback(error);
      },
    }),
  );
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    // Custom header forces browser preflight; strict origin checks prevent CSRF.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
        (req.get('X-Requested-With') !== 'hotel-admin' ||
         (req.get('Origin') && !allowedOrigins.includes(req.get('Origin'))))) {
      return res.status(403).json({ error: { code: 'INVALID_ORIGIN', message: '请求来源验证失败。' } });
    }
    next();
  });

  app.use("/api/health", createHealthRouter());
  app.use("/api/availability", requireAuth, availabilityRouter);
  app.use("/api/bookings", requireAuth, bookingRouter);
  app.use("/api/auth", authRouter);

  app.use((error, _request, response, _next) => {
    if (error.status && error.code) {
      return response.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
    }

    if (error.code === "23P01" || error.cause?.code === "23P01") {
      return response.status(409).json({
        error: {
          code: "BOOKING_CONFLICT",
          message: "该房间在所选日期内已有预订。",
        },
      });
    }

    console.error(error);
    return response.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "服务器暂时无法处理请求，请稍后重试。",
      },
    });
  });

  return app;
}
