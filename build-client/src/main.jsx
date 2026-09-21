import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import "./index.css";

import { AuthProvider } from "./context/AuthContext";
import { OfflineProvider } from "./context/OfflineContext";

import { ProjectProvider } from "./store/projectStore";
import { TaskProvider } from "./store/taskStore";
import { NotificationProvider } from "./store/notificationStore";
import { DocumentProvider } from "./store/documentStore";
import { BudgetProvider } from "./store/budgetStore";


ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <OfflineProvider>
      <AuthProvider>
        <ProjectProvider>

        <TaskProvider>
          <NotificationProvider>
            <DocumentProvider>
              <BudgetProvider>
                <App />
              </BudgetProvider>
            </DocumentProvider>
          </NotificationProvider>
        </TaskProvider>

        </ProjectProvider>
      </AuthProvider>
    </OfflineProvider>
  </React.StrictMode>
);
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch((error) => console.error("SiteVoxa service worker registration failed:", error)); });
}
