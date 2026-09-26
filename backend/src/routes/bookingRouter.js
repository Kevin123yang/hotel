import { Router } from 'express';

export function createBookingRouter({ bookingController }) {
  const router = Router();

  router.get('/export', bookingController.exportAll);
  router.post('/', bookingController.create);
  router.patch('/:id', bookingController.update);
  router.delete('/:id', bookingController.remove);

  return router;
}

