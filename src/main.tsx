import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { applyA11ySettings } from "./context/a11yStore";
import { router } from "./router";
import "./index.css";

// apply saved display settings before the first paint, so large text or the 2D view never "jump"
applyA11ySettings();

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing <div id=\"root\">");

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
