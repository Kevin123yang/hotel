function DateSelector({
  startDate,
  currentWeekStart,
  onDateChange,
  onPrevious,
  onNext,
  onCurrentWeek,
}) {
  return (
    <section id="start-date" className="toolbar section-anchor" aria-label="查询日期范围">
      <button className="secondary-button" type="button" onClick={onPrevious}>
        <span aria-hidden="true">←</span> 上一周
      </button>

      <label className="date-control">
        <span>本周周一</span>
        <input
          type="date"
          value={startDate}
          onChange={(event) => event.target.value && onDateChange(event.target.value)}
        />
      </label>

      <button className="secondary-button" type="button" onClick={onNext}>
        下一周 <span aria-hidden="true">→</span>
      </button>

      {startDate !== currentWeekStart && (
        <button className="text-button" type="button" onClick={onCurrentWeek}>
          回到本周
        </button>
      )}
    </section>
  );
}

export default DateSelector;
