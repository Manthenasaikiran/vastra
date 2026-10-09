import React from "react";
import { Navigate } from "react-router-dom";
import { getCurrentUser, getRole, isAuthenticated } from "../api";

const RoleRedirect: React.FC = () => {
  if (!isAuthenticated()) return <Navigate to="/home" replace />;

  const user = getCurrentUser();
  const role = getRole(user);

  if (role === "ADMIN") return <Navigate to="/admin" replace />;
  if (role === "DELIVERY_PARTNER") return <Navigate to="/delivery" replace />;

  return <Navigate to="/home" replace />;
};

export default RoleRedirect;
