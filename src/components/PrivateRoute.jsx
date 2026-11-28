import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/Auth";
import { Spin, Result } from "antd";

const PrivateRoute = ({ children, allowedRoles = [] }) => {
  const { user, userData, loading } = useAuth();
  const location = useLocation();

  // Role comes straight from the auth context — no extra state/effect needed.
  const role = userData?.role || null;

  // Loading Firebase Auth
  if (loading) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  // Not Logged In
  if (!user) {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Role Protection
  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(role)
  ) {
    return (
      <Result
        status="403"
        title="403"
        subTitle="You are not authorized to access this page."
      />
    );
  }

  return children;
};

export default PrivateRoute;
