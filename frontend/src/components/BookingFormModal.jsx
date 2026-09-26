import { useEffect, useRef, useState } from 'react';

function BookingFormModal({ config, roomIds, busy, error, onSubmit, onClose }) {
  const [values, setValues] = useState(null);
  const nameInputRef = useRef(null);

  useEffect(() => {
    if (!config) return;
    setValues(config.initialValues);
    window.setTimeout(() => nameInputRef.current?.focus(), 0);
  }, [config]);

  useEffect(() => {
    if (!config) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config, busy, onClose]);

  if (!config || !values) return null;

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(values);
  }

  const isEditing = config.mode === 'edit';

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-form-title">
        <div className="modal-heading">
          <div>
            <p>{isEditing ? '更新已有预订' : '为当前空房登记'}</p>
            <h2 id="booking-form-title">{isEditing ? '更新预订' : '新增预订'}</h2>
          </div>
          <button className="modal-close" type="button" onClick={onClose} disabled={busy} aria-label="关闭">
            ×
          </button>
        </div>

        <form className="booking-form" onSubmit={handleSubmit}>
          <label>
            <span>房间</span>
            <select value={values.roomId} onChange={(event) => updateField('roomId', event.target.value)}>
              {roomIds.map((roomId) => <option key={roomId} value={roomId}>{roomId}</option>)}
            </select>
          </label>

          <label>
            <span>客人姓名</span>
            <input
              ref={nameInputRef}
              type="text"
              value={values.guestName}
              maxLength="100"
              onChange={(event) => updateField('guestName', event.target.value)}
              placeholder="请输入姓名"
              required
            />
          </label>

          <div className="booking-date-fields">
            <label>
              <span>入住日期</span>
              <input type="date" value={values.checkIn} onChange={(event) => updateField('checkIn', event.target.value)} required />
            </label>
            <label>
              <span>退房日期</span>
              <input type="date" value={values.checkOut} min={values.checkIn} onChange={(event) => updateField('checkOut', event.target.value)} required />
            </label>
          </div>

          <label>
            <span>租金</span>
            <input type="number" min="0" max="9999999999.99" step="0.01"
              value={values.rent ?? ''} onChange={(event) => updateField('rent', event.target.value)}
              placeholder="价格/天" />
          </label>
          <label>
            <span>附言</span>
            <textarea rows="3" maxLength="2000" value={values.memo ?? ''}
              onChange={(event) => updateField('memo', event.target.value)}
              placeholder="附言" />
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose} disabled={busy}>取消</button>
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? '正在保存…' : isEditing ? '保存更新' : '创建预订'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default BookingFormModal;
