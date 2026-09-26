import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { formatLocalDate, getMondayOfWeek } from '../dateUtils.js';

function SelectDatePage() {
  const [startDate, setStartDate] = useState(
    formatLocalDate(new Date()),
  );

  const navigate = useNavigate();

  function handleSubmit(event) {
    event.preventDefault();
    const weekStart = getMondayOfWeek(startDate);
    navigate(
      `/availability?start=${encodeURIComponent(weekStart)}&selected=${encodeURIComponent(startDate)}`,
    );
  }

  return (
    <main className="app-shell">
      <Link to="/">← 返回首页</Link>

      <h1>选择要查看的一周</h1>

      <form onSubmit={handleSubmit}>
        <label className="date-control">
          <span>选择这一周中的任意日期</span>

          <input
            type="date"
            value={startDate}
            onChange={(event) =>
              setStartDate(event.target.value)
            }
            required
          />
        </label>

        <button type="submit">
          查看当天房态
        </button>
      </form>
    </main>
  );
}

export default SelectDatePage;
