import { Router } from 'express';

export function createBookingRouter({ bookingController }) {
  const router = Router();

  router.post('/', bookingController.create);
  router.patch('/:id', bookingController.update);
  router.delete('/:id', bookingController.remove);

  return router;
}

