import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./i18n";
import "./main.css";
import { applyTheme, loadTheme } from "./theme";

// Set the theme before the first render, so the page never flashes in the other one.
applyTheme(loadTheme());

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
