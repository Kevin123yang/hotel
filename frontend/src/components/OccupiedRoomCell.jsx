function OccupiedRoomCell({ roomId, booking, onOpen }) {
  return (
    <button
      className="status status-occupied occupied-cell"
      type="button"
      onClick={() => onOpen({ roomId, booking })}
      aria-label={`${roomId} 已占用，点击查看预订详情`}
    >
      <span className="status-label">
        <i aria-hidden="true" />
        已占用
      </span>
      <small>查看详情</small>
    </button>
  );
}

export default OccupiedRoomCell;

