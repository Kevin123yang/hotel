import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { fetchAvailability } from "../api.js";
import AvailabilitySummary from "../components/AvailabilitySummary.jsx";
import AvailabilityTable from "../components/AvailabilityTable.jsx";
import RequestState from "../components/RequestState.jsx";
import DateSelector from "../components/DateSelector.jsx";
import { formatLocalDate, getMondayOfWeek, shiftCalendarDate } from "../dateUtils.js";

function AvailabilityPage() {
  const currentWeekStart = useMemo(
    () => getMondayOfWeek(formatLocalDate(new Date())),
    [],
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const requestedStart = searchParams.get("start") || currentWeekStart;
  const startDate = getMondayOfWeek(requestedStart);

  const [data, setData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(startDate);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const changeStartDate = (date) => {
    setSearchParams({ start: getMondayOfWeek(date) });
  };

  useEffect(() => {
    if (requestedStart !== startDate) {
      setSearchParams({ start: startDate }, { replace: true });
    }
  }, [requestedStart, setSearchParams, startDate]);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setData(null);
    fetchAvailability(startDate, {
      signal: controller.signal,
    })
      .then((result) => {
        setData(result);
        setSelectedDate(result.dates[0].date);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [startDate, reloadKey]);

  const selectedDay =
    data?.dates.find((day) => day.date === selectedDate) ?? null;

  return (
    <main className="app-shell">
      <nav>
        <Link to="/">首页</Link>
        {" · "}
        <Link to="/select-date">重新选择日期</Link>
      </nav>
      <h1>周房态</h1>
      <p>周一：{startDate}</p>
      <DateSelector
        startDate={startDate}
        currentWeekStart={currentWeekStart}
        onDateChange={changeStartDate}
        onPrevious={() => changeStartDate(shiftCalendarDate(startDate, -7))}
        onNext={() => changeStartDate(shiftCalendarDate(startDate, 7))}
        onCurrentWeek={() => changeStartDate(currentWeekStart)}
      />

      <RequestState
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((current) => current + 1)}
      />

      {!loading && data && (
        <>
          <AvailabilitySummary selectedDay={selectedDay} />

          <AvailabilityTable
            data={data}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onDataChanged={() => setReloadKey((current) => current + 1)}
          />
        </>
      )}
    </main>
  );
}

export default AvailabilityPage;
