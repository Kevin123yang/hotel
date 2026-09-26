const ROOM_IDS = ['2A', '2B', '3A', '3B', '4A', '4B', '4C', '5A', '5B', '5C'];

// Repository 只负责读取数据。以后接 PostgreSQL 时，只替换这一层。
export function createSampleBookingRepository() {
  return {
    source: 'sample',
    isSampleData: true,

    async getRooms() {
      return ROOM_IDS.map((id) => ({ id }));
    },

    async getAllBookings() { return []; },

    async getBookings() {
      return [];
    },
  };
}
