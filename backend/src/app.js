import cors from 'cors';
import express from 'express';
import { createAvailabilityController } from './controllers/availabilityController.js';
import { createBookingController } from './controllers/bookingController.js';
import { createSampleBookingRepository } from './repositories/sampleBookingRepository.js';
import { createAvailabilityRouter } from './routes/availabilityRouter.js';
import { createBookingRouter } from './routes/bookingRouter.js';
import { createHealthRouter } from './routes/healthRouter.js';
import { createAvailabilityService } from './services/availabilityService.js';
import { createBookingService } from './services/bookingService.js';

export function createApp({ repository = createSampleBookingRepository() } = {}) {
  const app = express();

  // App 是组合入口：repository → service → controller → router。
  const availabilityService = createAvailabilityService({ repository });
  const availabilityController = createAvailabilityController({ availabilityService });
  const availabilityRouter = createAvailabilityRouter({ availabilityController });
  const bookingService = createBookingService({ repository });
  const bookingController = createBookingController({ bookingService });
  const bookingRouter = createBookingRouter({ bookingController });

  app.disable('x-powered-by');
  const allowedOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(cors({
    origin(origin, callback) {
      // 无 Origin 的本机工具请求可以通过；未配置时保持本地开发兼容。
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const error = new Error('该网站来源不允许访问 API。');
      error.status = 403;
      error.code = 'CORS_ORIGIN_DENIED';
      return callback(error);
    },
  }));
  app.use(express.json());

  app.use('/api/health', createHealthRouter());
  app.use('/api/availability', availabilityRouter);
  app.use('/api/bookings', bookingRouter);

  app.use((error, _request, response, _next) => {
    if (error.status && error.code) {
      return response.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
        },
      });
    }

    if (error.code === '23P01') {
      return response.status(409).json({
        error: {
          code: 'BOOKING_CONFLICT',
          message: '该房间在所选日期内已有预订。',
        },
      });
    }

    console.error(error);
    return response.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '服务器暂时无法处理请求，请稍后重试。',
      },
    });
  });

  return app;
}
