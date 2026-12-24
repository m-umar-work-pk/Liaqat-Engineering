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
import Reports from '../Dashboard/Reports';
import Invoices from '../Dashboard/Invoices';
import Inventory from '../Dashboard/Inventory';
import Suppliers from '../Dashboard/Suppliers';
import Schedule from '../Dashboard/Schedule';
import Chat from '../Dashboard/Chat';

import PageNotFound from '@/components/pageNotFound';
// ... (your other imports)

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

            {/* CRUD Modules - Protected by role (Example: Admin only) */}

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

            {/* Business modules */}
            <Route path='/reports/*' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <Reports />
                </PrivateRoute>
            } />

            <Route path='/invoices/*' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <Invoices />
                </PrivateRoute>
            } />

            <Route path='/inventory/*' element={
                <PrivateRoute allowedRoles={['Admin', 'Worker']}>
                    <Inventory />
                </PrivateRoute>
            } />

            <Route path='/suppliers/*' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <Suppliers />
                </PrivateRoute>
            } />

            <Route path='/schedule/*' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <Schedule />
                </PrivateRoute>
            } />

            <Route path='/chat/*' element={
                <PrivateRoute allowedRoles={['Admin', 'Customer', 'Worker']}>
                    <Chat />
                </PrivateRoute>
            } />

            <Route path='/dashboard/*' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <Overview />
                </PrivateRoute>
            } />
            <Route path='/settings/*' element={
                <PrivateRoute allowedRoles={['Admin']}>
                    <Settings />
                </PrivateRoute>
            } />

            <Route path='/recyclebin/*' element={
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