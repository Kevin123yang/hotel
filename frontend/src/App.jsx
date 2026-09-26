

import { Navigate, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage.jsx";
import SelectDatePage from "./pages/SelectDatePage.jsx";
import AvailabilityPage from "./pages/AvailabilityPage.jsx";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route path="/select-date" element={<SelectDatePage />} />

      <Route path="/availability" element={<AvailabilityPage />} />
      <Route path="/availability/details" element={<AvailabilityPage view="details" />} />
      <Route path="/availability/today" element={<Navigate to="/availability" replace />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
