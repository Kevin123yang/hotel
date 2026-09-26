const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function requestJson(url, options = {}) {
  const response = await fetch(`${API_BASE_URL}${url}`, options);
  const body = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(body?.error?.message || `请求失败（${response.status}）`);
  }

  return body;
}

export async function fetchAvailability(start, { signal } = {}) {
  const body = await requestJson(`/api/availability?start=${encodeURIComponent(start)}`, { signal });

  if (!body?.meta || !Array.isArray(body.rooms) || !Array.isArray(body.dates)) {
    throw new Error('后端返回的数据格式不完整，未将缺失数据当作空房。');
  }

  return body;
}

export async function createBooking(booking) {
  return requestJson('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(booking),
  });
}

export async function updateBooking(id, booking) {
  return requestJson(`/api/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(booking),
  });
}

export async function deleteBooking(id) {
  return requestJson(`/api/bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchAllBookings() {
  const body = await requestJson('/api/bookings/export', { cache: 'no-store' });
  if (!Array.isArray(body?.bookings)) throw new Error('预订导出数据格式无效。');
  return body.bookings;
}
