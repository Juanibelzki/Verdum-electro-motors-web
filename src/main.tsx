import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import AdminApp from "./admin/AdminApp";
import { initTracking } from "./data/tracking";

const isAdminRoute = /^\/admin(?:\.html)?(?:\/.*)?$/i.test(
  window.location.pathname
);

// La medición es solo para la web pública, nunca para el panel.
if (!isAdminRoute) initTracking();

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isAdminRoute ? <AdminApp /> : <App />}</StrictMode>
);
