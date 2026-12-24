import { Route, Routes, Navigate } from 'react-router-dom';
import All from './All';
import Add from './Add';

const Orders = () => {
    return (
        <Routes>
            {/* Bare /dashboard/orders → land on the list instead of the 404 route */}
            <Route path='' element={<Navigate to="all" replace />} />

            <Route path='all' element={<All />} />
            <Route path='add' element={<Add />} />
            <Route path='*' element={<h1>Page Not Found!</h1>} />
        </Routes>
    );
};

export default Orders;