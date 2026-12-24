import { Route, Routes, Navigate } from 'react-router-dom';
import { useAuth } from '@/context/Auth';
import All from './All';
import Add from './Add';

// Simple helper component to protect routes (Admin only)
const AdminRoute = ({ children }) => {
    const { userData, loading } = useAuth();

    // Wait for Firebase Auth to resolve before deciding
    if (loading) return null;

    return userData?.role === 'Admin' ? children : <Navigate to="/dashboard/orders/all" replace />;
};

const Orders = () => {
    return (
        <Routes>
            {/* Bare /dashboard/orders → land on the list instead of the 404 route */}
            <Route path='' element={<Navigate to="all" replace />} />

            <Route path='all' element={<All />} />
            
            {/* Admin-only protected route */}
            <Route path='add' element={
                <AdminRoute>
                    <Add />
                </AdminRoute>
            } />
            
            <Route path='*' element={<h1>Page Not Found!</h1>} />
        </Routes>
    );
};

export default Orders;