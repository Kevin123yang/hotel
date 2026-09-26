export function createBookingController({ bookingService }) {
  return {
    async exportAll(request, response, next) {
      try {
        response.set('Cache-Control', 'no-store');
        return response.json({ bookings: await bookingService.exportAll() });
      } catch (error) {
        return next(error);
      }
    },

    async create(request, response, next) {
      try {
        const booking = await bookingService.create(request.body);
        return response.status(201).json({ booking });
      } catch (error) {
        return next(error);
      }
    },

    async update(request, response, next) {
      try {
        const booking = await bookingService.update(request.params.id, request.body);
        return response.json({ booking });
      } catch (error) {
        return next(error);
      }
    },

    async remove(request, response, next) {
      try {
        await bookingService.remove(request.params.id);
        return response.status(204).send();
      } catch (error) {
        return next(error);
      }
    },
  };
}

