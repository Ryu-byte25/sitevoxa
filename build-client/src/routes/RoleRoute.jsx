
import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import {
  useAuth,
} from "@/context/AuthContext";


/*
|--------------------------------------------------------------------------
| RoleRoute
|--------------------------------------------------------------------------
|
| Frontend authorization guard.
|
| ProtectedRoute handles:
|   "Is the user authenticated?"
|
| RoleRoute handles:
|   "Is the authenticated user allowed to access this route?"
|
| This is NOT a replacement for backend authorization.
| The backend must still enforce all permissions.
|
|--------------------------------------------------------------------------
*/

export default function RoleRoute({
  allowedRoles = [],
}) {
  const {
    roleName,
    loading,
    isAuthenticated,
  } = useAuth();

  const location = useLocation();


  /*
  |--------------------------------------------------------------------------
  | Wait for authentication state
  |--------------------------------------------------------------------------
  |
  | ProtectedRoute normally handles this already, but keeping the loading
  | guard here makes RoleRoute safe and reusable if its placement changes
  | later.
  |
  */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-sm text-muted-foreground">
          Loading SiteVoxa...
        </div>
      </div>
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Authentication Safety
  |--------------------------------------------------------------------------
  |
  | This should normally be handled by ProtectedRoute.
  | We keep this check so RoleRoute never renders protected content when
  | there is no authenticated user.
  |
  */

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
        }}
      />
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Normalize Current Role
  |--------------------------------------------------------------------------
  */

  const normalizedRole =
    String(roleName || "")
      .trim()
      .toLowerCase();


  /*
  |--------------------------------------------------------------------------
  | Normalize Allowed Roles
  |--------------------------------------------------------------------------
  */

  const normalizedAllowedRoles =
    Array.isArray(allowedRoles)
      ? allowedRoles
          .map((role) =>
            String(role || "")
              .trim()
              .toLowerCase()
          )
          .filter(Boolean)
      : [];


  /*
  |--------------------------------------------------------------------------
  | Authorization Check
  |--------------------------------------------------------------------------
  */

  const hasPermission =
    normalizedRole &&
    normalizedAllowedRoles.includes(
      normalizedRole
    );


  /*
  |--------------------------------------------------------------------------
  | Unauthorized
  |--------------------------------------------------------------------------
  |
  | Redirect unauthorized users to the dashboard rather than rendering
  | an internal page.
  |
  | For example:
  |
  | Client visits:
  |   /tasks
  |
  | Result:
  |   /
  |
  */

  if (!hasPermission) {
    return (
      <Navigate
        to="/"
        replace
        state={{
          unauthorized: true,
          from: location,
        }}
      />
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Authorized
  |--------------------------------------------------------------------------
  */

  return <Outlet />;
}
