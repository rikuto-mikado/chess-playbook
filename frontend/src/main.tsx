import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./App";
import { SettingsProvider } from "./hooks/useSettings";
import { ProgressProvider } from "./hooks/useProgress";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SettingsProvider>
      <ProgressProvider>
        <App />
      </ProgressProvider>
    </SettingsProvider>
  </StrictMode>,
);
