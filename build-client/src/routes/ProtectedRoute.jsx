import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import {
  useAuth,
} from "@/context/AuthContext";


export default function ProtectedRoute() {
  const {
    isAuthenticated,
    loading,
  } = useAuth();

  const location =
    useLocation();


  /* -------------------------------------------------------
     WAIT FOR AUTHENTICATION TO INITIALIZE
  ------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-sm text-muted-foreground">
          Loading SiteVoxa...
        </div>
      </div>
    );
  }


  /* -------------------------------------------------------
     NOT AUTHENTICATED
  ------------------------------------------------------- */

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from:
            location,
        }}
      />
    );
  }


  return <Outlet />;
}