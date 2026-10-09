import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getRole, isAuthenticated } from "../api";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const location = useLocation();

  if (!isAuthenticated()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = getRole();

    if (!role || !allowedRoles.includes(role)) {
      if (role === "ADMIN") return <Navigate to="/admin" replace />;
      if (role === "DELIVERY_PARTNER") return <Navigate to="/delivery" replace />;
      return <Navigate to="/home" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
