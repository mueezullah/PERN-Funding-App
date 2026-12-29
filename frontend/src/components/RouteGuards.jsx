import { Navigate } from "react-router-dom";
import { getUserRole } from "../lib/authStore";

/**
   Redirects unauthenticated users to /login.
   Used for any route that requires a logged-in user.
 */
export const PrivateRoute = ({ element, isAuthenticated, isLoading }) => {
    if (isLoading) return null;  // future update -> if (isLoading) return <LoadingSpinner />;
    return isAuthenticated ? element : <Navigate to="/" />;
};

/**
   Redirects authenticated users away from public pages (login/signup)
   to their role-appropriate dashboard.
 */
export const PublicRoute = ({ element, isAuthenticated, isLoading }) => {
    if (isLoading) return null; // future update -> if (isLoading) return <LoadingSpinner />;
    if (!isAuthenticated) return element;

    const role = getUserRole();
    const target = role === "admin" ? "/admin/dashboard" : role === "user" ? "/feed" : "/";
    return <Navigate to={target} />;
};

/**
   Generic role-based route guard.
   Pass `allowedRoles` as an array, the user's role must be in the list.
  
   Usage:
     <RoleRoute element={<AdminDashboard />} allowedRoles={["admin"]} ... />
     <RoleRoute element={<ModPanel />} allowedRoles={["admin", "moderator"]} ... />
 */
export const RoleRoute = ({ element, allowedRoles, isAuthenticated, isLoading }) => {
    if (isLoading) return null;
    if (!isAuthenticated) return <Navigate to="/" />;

    const role = getUserRole();
    if (!allowedRoles.includes(role)) return <Navigate to="/" />;

    return element;
};
