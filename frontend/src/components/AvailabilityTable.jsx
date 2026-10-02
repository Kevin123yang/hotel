import { formatDateLabel } from "../dateUtils.js";
import useBookingActions from "../hooks/useBookingActions.js";
import AvailableRoomCell from "./AvailableRoomCell.jsx";
import OccupiedRoomCell from "./OccupiedRoomCell.jsx";
import BookingDetailsModal from "./BookingDetailsModal.jsx";
import BookingFormModal from "./BookingFormModal.jsx";

function AvailabilityTable({
  data,
  selectedDate,
  onSelectDate,
  onDataChanged,
}) {
  const {
    selectedBooking,
    formConfig,
    mutationBusy,
    mutationError,
    openBookingDetails,
    closeBookingDetails,
    openCreateForm,
    openEditForm,
    closeForm,
    handleFormSubmit,
    handleDelete,
  } = useBookingActions(onDataChanged);

  function renderRoomAction(room, date) {
    if (room.status === "occupied" && room.booking) {
      return (
        <OccupiedRoomCell
          roomId={room.roomId}
          booking={room.booking}
          onOpen={({ roomId, booking }) => {
            openBookingDetails(roomId, booking, date);
          }}
        />
      );
    }

    if (room.status === "available") {
      return (
        <AvailableRoomCell
          roomId={room.roomId}
          onOpen={() => openCreateForm(room.roomId, date)}
        />
      );
    }

    return <span className="status">资料缺失</span>;
  }

  const selectedDay =
    data.dates.find(({ date }) => date === selectedDate) ?? data.dates[0];

  return (
    <>
      <section className="table-card">
        <div className="table-heading">
          <div>
            <h2>周房态明细</h2>
            <p>
              {data.meta.start} 至 {data.meta.end} ·
              点击空房可新增，点击已占用可查看详情
            </p>
          </div>
          <div className="legend" aria-label="状态图例">
            <span>
              <i className="legend-dot available-dot" />
              空房
            </span>
            <span>
              <i className="legend-dot occupied-dot" />
              已占用
            </span>
          </div>
        </div>

        <div className="table-scroll desktop-availability">
          <table>
            <thead>
              <tr>
                <th scope="col">日期</th>
                {data.rooms.map(({ id }) => (
                  <th scope="col" key={id}>
                    {id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.dates.map((day) => {
                const isSelected = day.date === selectedDate;
                return (
                  <tr
                    key={day.date}
                    className={isSelected ? "selected-row" : ""}
                    onClick={() => onSelectDate(day.date)}
                  >
                    <th scope="row">
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectDate(day.date)}
                      >
                        <span>{formatDateLabel(day.date)}</span>
                        <small>{day.date}</small>
                      </button>
                    </th>
                    {day.rooms.map((room) => (
                      <td key={room.roomId}>
                        {renderRoomAction(room, day.date)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mobile-availability">
          <div
            className="mobile-date-tabs"
            role="tablist"
            aria-label="选择日期"
          >
            {data.dates.map((day) => (
              <button
                key={day.date}
                type="button"
                role="tab"
                aria-selected={day.date === selectedDay.date}
                className={day.date === selectedDay.date ? "active" : ""}
                onClick={() => onSelectDate(day.date)}
              >
                <strong>{formatDateLabel(day.date)}</strong>
                <small>{day.date.slice(5)}</small>
              </button>
            ))}
          </div>

          <div className="mobile-selected-day">
            <strong>{formatDateLabel(selectedDay.date)}</strong>
            <span>
              {selectedDay.summary.available} 间空房 ·{" "}
              {selectedDay.summary.occupied} 间已占用
            </span>
          </div>

          <div className="mobile-room-grid">
            {selectedDay.rooms.map((room) => (
              <article
                className={`mobile-room-card mobile-room-${room.status}`}
                key={room.roomId}
              >
                <div className="mobile-room-name">
                  <strong>{room.roomId}</strong>
                  <span>客房</span>
                </div>
                {renderRoomAction(room, selectedDay.date)}
              </article>
            ))}
          </div>
        </div>
      </section>

      <BookingDetailsModal
        details={selectedBooking}
        busy={mutationBusy}
        error={selectedBooking ? mutationError : ""}
        onEdit={openEditForm}
        onDelete={handleDelete}
        onClose={closeBookingDetails}
      />

      <BookingFormModal
        config={formConfig}
        roomIds={data.rooms.map(({ id }) => id)}
        busy={mutationBusy}
        error={formConfig ? mutationError : ""}
        onSubmit={handleFormSubmit}
        onClose={closeForm}
      />
    </>
  );
}

export default AvailabilityTable;
