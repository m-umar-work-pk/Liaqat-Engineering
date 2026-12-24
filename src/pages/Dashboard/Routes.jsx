import { Route, Routes, Navigate } from 'react-router-dom';
import PrivateRoute from "@/components/PrivateRoute"; // Ensure this import is correct

// Import Frontend components
import Home from '../Frontend/Home';
import About from '../Frontend/About';
import Contact from '../Frontend/Contact';
import Services from '../Frontend/Services';
import Overview from '../Frontend/Dashboard';
// Import Dasboard components
import Machines from '../Dashboard/Machines';
import Projects from '../Dashboard/Projects';
import Customers from '../Dashboard/Customers';
import Users from '../Dashboard/Users';
import Orders from '../Dashboard/Orders';
import Settings from '../Dashboard/Settings';
import RecycleBin from '../Dashboard/RecycleBin';

import ChartPage from '../Dashboard/Chart';
import ChatPage from '../Dashboard/Chat';
import PageNotFound from '@/components/pageNotFound';

const AppRoutes = () => {
    return (
        <Routes>
            {/* Bare /dashboard → land on Home instead of the catch-all 404 */}
            <Route index element={<Navigate to="home" replace />} />

            <Route path='/home' element={
                <PrivateRoute allowedRoles={['Admin', 'Worker', 'Customer']}>
                    <Home />
                </PrivateRoute>
            } />
            <Route path='/about' element={
                <PrivateRoute allowedRoles={['Admin', 'Worker', 'Customer']}>
                    <About />
                </PrivateRoute>
            } />
            <Route path='/contact' element={
                <PrivateRoute allowedRoles={['Admin', 'Worker', 'Customer']}>
                    <Contact />
                </PrivateRoute>
            } />
            <Route path='/services' element={
                <PrivateRoute allowedRoles={['Admin', 'Worker', 'Customer']}>
                    <Services />
                </PrivateRoute>
            } />

            {/* CRUD Modules */}

            <Route path='/projects/*' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <Projects />
                </PrivateRoute>
            } />

            <Route path='/customers/*' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <Customers />
                </PrivateRoute>
            } />

            <Route path='/orders/*' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <Orders />
                </PrivateRoute>
            } />

            <Route path='/users/*' element={
                <PrivateRoute allowedRoles={['Admin', "Customer", "Worker"]}>
                    <Users />
                </PrivateRoute>
            } />

            <Route path='/machines/*' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <Machines />
                </PrivateRoute>
            } />

            <Route path='/charts' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <ChartPage />
                </PrivateRoute>
            } />

            <Route path='/chat' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer']}>
                    <ChatPage />
                </PrivateRoute>
            } />

            <Route path='/dashboard/*' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <Overview />
                </PrivateRoute>
            } />
            <Route path='/settings' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <Settings />
                </PrivateRoute>
            } />
            <Route path='/settings/recycle-bin' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <RecycleBin />
                </PrivateRoute>
            } />

            <Route path='*' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <PageNotFound />
                </PrivateRoute>
            } />
        </Routes>
    );
};

export default AppRoutes;