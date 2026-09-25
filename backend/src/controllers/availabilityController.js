import { parseCalendarDate } from '../utils/calendarDate.js';

// Controller 读取 HTTP 参数、调用 service，并决定返回的 HTTP 状态。
export function createAvailabilityController({ availabilityService }) {
  return {
    async getAvailability(request, response, next) {
      const { start } = request.query;

      if (!parseCalendarDate(start)) {
        return response.status(400).json({
          error: {
            code: 'INVALID_START_DATE',
            message: 'start 必须是有效的 YYYY-MM-DD 日历日期，例如 2026-09-25。',
          },
        });
      }

      try {
        const result = await availabilityService.getAvailability(start);
        return response.json(result);
      } catch (error) {
        return next(error);
      }
    },
  };
}

