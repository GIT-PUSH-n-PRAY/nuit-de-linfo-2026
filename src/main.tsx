import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { applyA11ySettings } from "./context/a11yStore";
import { prefetchRoutes, routes } from "./router";
import "./index.css";

// apply saved display settings before the first paint, so large text or the 2D view never "jump"
applyA11ySettings();

const router = createBrowserRouter(routes);
const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing <div id=\"root\">");

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

// once the first page is up, fetch the other pages' code in idle time: every later click is instant
window.addEventListener("load", prefetchRoutes, { once: true });
