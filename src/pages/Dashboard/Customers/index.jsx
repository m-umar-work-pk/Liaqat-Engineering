import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Spin } from "antd";
import { useAuth } from '@/context/Auth';

import All from "./All";
import Add from "./Add";
import Edit from "./Edit";

const AdminRoute = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const { userData } = useAuth();

  useEffect(() => {
    if (userData) {
      setRole(userData.role || "");
    }
    setLoading(false);
  }, [userData]);

  if (loading) {
    return (
      <div
        style={{
          height: "70vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  if (role !== "Admin") {
    return <Navigate to="/dashboard/customers/all" replace />;
  }

  return children;
};

const Customer = () => {
  return (
    <Routes>
      <Route path="all" element={<All />} />

        <Route
          path="add"
          element={
            <AdminRoute>
              <Add />
            </AdminRoute>
          }
        />

        <Route
          path="edit/:id"
          element={
            <AdminRoute>
              <Edit />
            </AdminRoute>
          }
        />

      <Route path="" element={<Navigate to="all" replace />} />

      <Route
        path="*"
        element={
          <div
            style={{
              textAlign: "center",
              padding: "50px",
            }}
          >
            <h1>404 - Page Not Found</h1>
          </div>
        }
      />
    </Routes>
  );
};

export default Customer;
