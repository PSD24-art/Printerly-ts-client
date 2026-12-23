import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../hooks/hooks";

type Role = "customer" | "admin" | "shopkeeper";

interface ProtectedRouteProps {
  allowedRoles: Role[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const { loading, user } = useAppSelector((state) => state.auth);
  console.log("user from protected route: ", user);
  if (loading) {
    return <h1>Loading session details</h1>;
  }

  //No user
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  //Wrong role
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/dashboard/${user.role}`} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
