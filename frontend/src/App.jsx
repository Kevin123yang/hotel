import { AuthProvider } from './auth/AuthProvider.jsx';
import RequireAuth from './auth/RequireAuth.jsx';


import { Navigate, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage.jsx";
import SelectDatePage from "./pages/SelectDatePage.jsx";
import AvailabilityPage from "./pages/AvailabilityPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";

function App() {
  return (
    <AuthProvider>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
      <Route path="/" element={<HomePage />} />

      <Route path="/select-date" element={<SelectDatePage />} />

      <Route path="/availability" element={<AvailabilityPage />} />
      <Route path="/availability/details" element={<AvailabilityPage view="details" />} />
      <Route path="/availability/today" element={<Navigate to="/availability" replace />} />

      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </AuthProvider>
  );
}

export default App;
