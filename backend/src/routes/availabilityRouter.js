import { Router } from 'express';

// Router 只声明 URL 和它对应的 controller 方法。
export function createAvailabilityRouter({ availabilityController }) {
  const router = Router();

  router.get('/', availabilityController.getAvailability);

  return router;
}

