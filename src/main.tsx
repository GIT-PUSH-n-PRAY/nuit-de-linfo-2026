import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { applyA11ySettings, loadA11ySettings } from "./hooks/useA11ySettings";
import { router } from "./router";
import "./index.css";

// apply saved display settings before the first paint, so large text never "jumps"
applyA11ySettings(loadA11ySettings());

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing <div id=\"root\">");

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
