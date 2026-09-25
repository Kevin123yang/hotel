export function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftCalendarDate(dateText, amount) {
  const [year, month, day] = dateText.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + amount);
  return formatLocalDate(date);
}

export function getMondayOfWeek(dateText) {
  const [year, month, day] = dateText.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  // 无效日期交给 API 的原有错误处理，不在这里静默改成其他日期。
  if (formatLocalDate(date) !== dateText) return dateText;

  const dayOfWeek = date.getDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  date.setDate(date.getDate() - daysSinceMonday);
  return formatLocalDate(date);
}

export function formatDateLabel(dateText) {
  const [year, month, day] = dateText.split('-').map(Number);
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  }).format(new Date(year, month - 1, day));
}
