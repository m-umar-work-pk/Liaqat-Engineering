import { Route, Routes } from 'react-router-dom';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/Auth';

import Hero from './Hero';
import Details from './Details';
import Add from './Add';
import PageNotFound from '@/components/pageNotFound';

const AdminRoute = ({ children }) => {
  const { userData } = useAuth();
  if (userData?.role !== 'Admin') return <Navigate to="/dashboard/machines" replace />;
  return children;
};

const Machine = () => {
    return (
        <Routes>
            <Route index element={<Hero />} />
            <Route path='hero' element={<Hero />} />
            <Route path='details/:machineId' element={<Details />} />
            <Route path='add' element={<AdminRoute><Add /></AdminRoute>} />
            <Route path='edit/:machineId' element={<AdminRoute><Add /></AdminRoute>} />
            <Route path='*' element={<PageNotFound />} />
        </Routes>
    );
};

export default Machine;
