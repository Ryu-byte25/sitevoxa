import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import AppLayout from "@/components/layout/AppLayout";

import Dashboard from "@/pages/Dashboard";
import Projects from "@/pages/Projects";
import Notifications from "@/pages/Notifications";
import ProjectDetails from "@/pages/ProjectDetails";
import ProjectProgress from "@/pages/ProjectProgress";
import Tasks from "@/pages/Tasks";
import Workers from "@/pages/Workers";
import Clients from "@/pages/Clients";
import ClientDetails from "@/pages/ClientDetails";
import Directory from "@/pages/Directory";
import Documents from "@/pages/Documents";
import Messages from "@/pages/Messages";
import Reports from "@/pages/Reports";
import Calendar from "@/pages/Calendar";
import Settings from "@/pages/Settings";
import ERP from "@/pages/ERP";
import Procurement from "../pages/Procurement.jsx";
import Tenders from "@/pages/Tenders";

import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import AcceptInvitation from "@/pages/auth/AcceptInvitation";

import Budget from "@/pages/Budget";
import BudgetOverview from "@/pages/BudgetOverview";
import SiteMode from "@/pages/SiteMode";
import SyncCenter from "@/pages/SyncCenter";
import Weather from "@/pages/Weather";

import ProtectedRoute from "@/routes/ProtectedRoute";
import RoleRoute from "@/routes/RoleRoute";

/*
APP ROUTES
--------------------------------------------------------------------------
Public:
/login
/accept-invitation?token=...

Protected:
Everything inside ProtectedRoute

Role protected:
Internal modules are restricted by company role.
--------------------------------------------------------------------------
*/

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* =====================================================
            PUBLIC ROUTES
        ===================================================== */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/accept-invitation"
          element={<AcceptInvitation />}
        />

        {/* =====================================================
            PROTECTED APPLICATION
        ===================================================== */}

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {/* =================================================
                DASHBOARD
            ================================================= */}

            <Route
              index
              element={<Dashboard />}
            />
            <Route
               path="notifications"
              element={<Notifications />}
            />
          

            {/* =================================================
                PROJECTS
            ================================================= */}

            <Route
              path="projects"
              element={<Projects />}
            />

            <Route
              path="projects/:projectId"
              element={<ProjectDetails />}
            />
            <Route
               path="projects/:projectId/progress"
               element={<ProjectProgress />}
            />

            {/* =================================================
                PROJECT BUDGET
            ================================================= */}

            <Route
              path="projects/:projectId/budget"
              element={<Budget />}
            />

            {/* =================================================
                GLOBAL / INTERNAL BUDGET
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                  ]}
                />
              }
            >
              <Route
                path="budget"
                element={<BudgetOverview />}
              />
            </Route>

            {/* =================================================
                SITE MODE
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                    "site_engineer",
                    "worker",
                  ]}
                />
              }
            >
              <Route
                path="site-mode"
                element={<SiteMode />}
              />
            </Route>

            <Route
              path="sync"
              element={<SyncCenter />}
            />

            <Route
              path="weather"
              element={<Weather />}
            />

            {/* =================================================
                TASKS
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                    "site_engineer",
                    "worker",
                  ]}
                />
              }
            >
              <Route
                path="tasks"
                element={<Tasks />}
              />

              <Route
                path="projects/:projectId/tasks"
                element={<Tasks />}
              />
            </Route>

            {/* =================================================
                WORKERS
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                    "site_engineer",
                  ]}
                />
              }
            >
              <Route
                path="workers"
                element={<Workers />}
              />
            </Route>

            {/* =================================================
                CLIENT MANAGEMENT
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                  ]}
                />
              }
            >
              <Route
                path="clients"
                element={<Clients />}
              />

              <Route
                path="clients/:clientId"
                element={<ClientDetails />}
              />
            </Route>

            {/* =================================================
                DIRECTORY
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                    "site_engineer",
                    "worker",
                  ]}
                />
              }
            >
              <Route
                path="directory"
                element={<Directory />}
              />
            </Route>

            {/* =================================================
                DOCUMENTS
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                    "site_engineer",
                    "worker",
                  ]}
                />
              }
            >
              <Route
                path="documents"
                element={<Documents />}
              />
            </Route>

            {/* =================================================
                MESSAGES
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                    "site_engineer",
                    "worker",
                  ]}
                />
              }
            >
              <Route
                path="messages"
                element={<Messages />}
              />
            </Route>

            {/* =================================================
                CALENDAR
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                    "site_engineer",
                    "worker",
                    "client",
                  ]}
                />
              }
            >
              <Route
                path="calendar"
                element={<Calendar />}
              />
            </Route>

            {/* =================================================
                REPORTS
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "project_manager",
                  ]}
                />
              }
            >
              <Route
                path="reports"
                element={<Reports />}
              />
            </Route>

            {/* =================================================
                ERP OPERATIONS
            ================================================= */}
            <Route element={<RoleRoute allowedRoles={["owner", "admin", "project_manager", "site_engineer"]} />}>
              <Route path="erp" element={<ERP />} />
            </Route>
              <Route
  path="procurement"
  element={<Procurement />}
/>
 <Route path="tenders" element={<Tenders />} />

            {/* =================================================
                SETTINGS
            ================================================= */}

            <Route
              element={
                <RoleRoute
                  allowedRoles={[
                    "owner",
                    "admin",
                    "client",
                  ]}
                />
              }
            >
              <Route
                path="settings"
                element={<Settings />}
              />
            </Route>
          </Route>
        </Route>

        {/* =====================================================
            UNKNOWN ROUTES
        ===================================================== */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}