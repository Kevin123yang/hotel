function AvailableRoomCell({ roomId, onOpen }) {
  return (
    <button
      className="status status-available available-cell"
      type="button"
      onClick={onOpen}
      aria-label={`${roomId} 空房，点击新增预订`}
    >
      <span className="status-label">
        <i aria-hidden="true" />
        空房
      </span>
      <small>新增预订</small>
    </button>
  );
}

export default AvailableRoomCell;

