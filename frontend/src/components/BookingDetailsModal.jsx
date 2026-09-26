import { useEffect, useRef } from 'react';
import { formatDateLabel } from '../dateUtils.js';

function BookingDetailsModal({ details, busy, error, onEdit, onDelete, onClose }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!details) return undefined;

    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [details, onClose]);

  if (!details) return null;

  const { roomId, selectedDate, booking } = details;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="booking-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
      >
        <div className="modal-heading">
          <div>
            <p>{booking.isSample ? '示例预订详情' : '预订详情'}</p>
            <h2 id="booking-modal-title">房间 {roomId}</h2>
          </div>
          <button
            ref={closeButtonRef}
            className="modal-close"
            type="button"
            onClick={onClose}
            aria-label="关闭预订详情"
          >
            ×
          </button>
        </div>

        <div className="booking-details">
          <div>
            <span>客人</span>
            <strong>{booking.guestName}</strong>
          </div>
          <div>
            <span>入住日期</span>
            <strong>{formatDateLabel(booking.checkIn)}</strong>
            <small>{booking.checkIn}</small>
          </div>
          <div>
            <span>退房日期</span>
            <strong>{formatDateLabel(booking.checkOut)}</strong>
            <small>{booking.checkOut}</small>
          </div>
          <div><span>rent</span><strong>{booking.rent ?? '未填写'}</strong></div>
          <div><span>memo</span><strong className="booking-memo">{booking.memo || '未填写'}</strong></div>
        </div>

        <p className="stay-rule">
          查询日期 {selectedDate} 在本次住宿期间内。退房日当天可再次入住。
        </p>
        {booking.isSample && (
          <div className="modal-sample-note">仅为虚构示例客人，不是真实个人资料</div>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="modal-actions booking-detail-actions">
          <button className="danger-button" type="button" onClick={onDelete} disabled={busy}>
            {busy ? '正在删除…' : '删除预订'}
          </button>
          <button className="primary-button" type="button" onClick={onEdit} disabled={busy}>
            更新预订
          </button>
        </div>
      </section>
    </div>
  );
}

export default BookingDetailsModal;
