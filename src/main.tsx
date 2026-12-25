import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./app";
import { startSimulation } from "./store/store";
import { ToastProvider } from "./ui";
import "@fontsource-variable/plus-jakarta-sans";
import "./ui/base.css";

startSimulation();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename="/dorver">
      <ToastProvider><App /></ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);
