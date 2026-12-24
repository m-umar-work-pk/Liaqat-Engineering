import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Spin } from "antd";
import { useAuth } from '@/context/Auth';
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import All from "./All";
import Add from "./Add";
import Edit from "./Edit";
import PageNotFound from "@/components/pageNotFound";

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
      <div style={{ height: "70vh", display: "flex", justifyContent: "center", alignItems: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (role !== "Admin") {
    return <Navigate to="/dashboard/projects/all" replace />;
  }

  return children;
};

const Projects = () => {
  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} newestOnTop={true} closeOnClick />
      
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
            <PageNotFound />
          }
        />
      </Routes>
    </>
  );
};

export default Projects;
