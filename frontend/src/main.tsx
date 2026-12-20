import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./styles.css";
import { AuthProvider } from "./context/AuthContext";
import { JobsProvider } from "./context/JobsContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Offers from "./pages/Offers";
import LegalTerms from "./pages/LegalTerms";
import LegalPrivacy from "./pages/LegalPrivacy";
import LegalCookies from "./pages/LegalCookies";
import Admin from "./pages/Admin";

function App() {
  return (
    <Routes>
      <Route path="/acceso" element={<Auth />} />
      <Route path="/terminos" element={<LegalTerms />} />
      <Route path="/privacidad" element={<LegalPrivacy />} />
      <Route path="/cookies" element={<LegalCookies />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/" element={<Navigate to="/acceso" replace />} />

      <Route path="/inicio" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/perfil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/ofertas" element={<ProtectedRoute><Offers /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/inicio" replace />} />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <JobsProvider>
            <App />
          </JobsProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
