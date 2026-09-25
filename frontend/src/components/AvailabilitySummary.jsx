import { formatDateLabel } from '../dateUtils.js';

function AvailabilitySummary({ selectedDay }) {
  return (
    <section className="summary-card" aria-live="polite">
      <div className="summary-date">
        <span>当前选中</span>
        <strong>{selectedDay ? formatDateLabel(selectedDay.date) : '—'}</strong>
        <small>{selectedDay?.date}</small>
      </div>

      <div className="metric available-metric">
        <span>空房</span>
        <strong>{selectedDay?.summary.available ?? '—'}</strong>
        <small>间可预订</small>
      </div>

      <div className="metric occupied-metric">
        <span>已占用</span>
        <strong>{selectedDay?.summary.occupied ?? '—'}</strong>
        <small>间客房</small>
      </div>

      <div className="available-list">
        <span>空房房号</span>
        <div>
          {selectedDay?.summary.availableRoomIds.map((roomId) => <b key={roomId}>{roomId}</b>)}
          {selectedDay?.summary.availableRoomIds.length === 0 && <em>当天无空房</em>}
        </div>
      </div>
    </section>
  );
}

export default AvailabilitySummary;

