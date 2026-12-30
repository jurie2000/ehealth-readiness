import "@fontsource/caprasimo/400.css";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/600.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./stil/app.css";

const wurzel = document.getElementById("root");
if (!wurzel) throw new Error("#root fehlt");
createRoot(wurzel).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
