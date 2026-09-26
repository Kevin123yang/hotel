import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { fetchAvailability } from "../api.js";
import AvailabilitySummary from "../components/AvailabilitySummary.jsx";
import AvailabilityTable from "../components/AvailabilityTable.jsx";
import RequestState from "../components/RequestState.jsx";
import { formatLocalDate, getMondayOfWeek } from "../dateUtils.js";

function AvailabilityPage({ view = "summary" }) {
  const showDetails = view === "details";
  const today = useMemo(() => formatLocalDate(new Date()), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedStart = searchParams.get("start") || today;
  const startDate = getMondayOfWeek(requestedStart);
  const requestedSelectedDate = searchParams.get("selected") || requestedStart;

  const [data, setData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(requestedSelectedDate);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (
      requestedStart !== startDate ||
      !searchParams.has("start") ||
      !searchParams.has("selected")
    ) {
      setSearchParams(
        { start: startDate, selected: requestedSelectedDate },
        { replace: true },
      );
    }
  }, [requestedSelectedDate, requestedStart, searchParams, setSearchParams, startDate]);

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

  useEffect(() => {
    if (!data) return;
    const selectedDateExists = data.dates.some(
      (day) => day.date === requestedSelectedDate,
    );
    setSelectedDate(
      selectedDateExists ? requestedSelectedDate : data.dates[0].date,
    );
  }, [data, requestedSelectedDate]);

  function selectDate(date) {
    setSelectedDate(date);
    setSearchParams(
      { start: startDate, selected: date },
      { replace: true },
    );
  }

  const selectedDay =
    data?.dates.find((day) => day.date === selectedDate) ?? null;

  return (
    <main className="app-shell">
      <nav>
        <Link to="/">首页</Link>
        {" · "}
        <Link to="/select-date">重新选择日期</Link>
        {showDetails && (
          <>
            {" · "}
            <Link to={`/availability?start=${encodeURIComponent(startDate)}&selected=${encodeURIComponent(selectedDate)}`}>返回当天房态</Link>
          </>
        )}
      </nav>
      <h1>{showDetails ? "" : "当天房态"}</h1>
      {!showDetails && data && (
        <p className="subtitle">{data.meta.start} 至 {data.meta.end}</p>
      )}

      <RequestState
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((current) => current + 1)}
      />

      {!loading && data && (
        <>
          {showDetails ? (
            <AvailabilityTable
              data={data}
              selectedDate={selectedDate}
              onSelectDate={selectDate}
              onDataChanged={() => setReloadKey((current) => current + 1)}
            />
          ) : (
            <>
              <AvailabilitySummary selectedDay={selectedDay} />
              <nav className="home-actions availability-actions">
                <Link
                  className="primary-link"
                  to={`/availability/details?start=${encodeURIComponent(startDate)}&selected=${encodeURIComponent(selectedDate)}`}
                >
                  查看房态明细
                </Link>
              </nav>
            </>
          )}
        </>
      )}
    </main>
  );
}

export default AvailabilityPage;
