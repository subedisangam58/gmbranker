import {lazy, Suspense} from 'react'
import { Routes, Route } from 'react-router-dom'
import DashboardLayout from '../layouts/DashboardLayout'
import AuthLayout from '../layouts/AuthLayout'
import PrivateRoute from './PrivateRoute'
import PublicRoute from './PublicRoute'

const Login = lazy(() => import('../pages/auth/Login'))
const Register = lazy(() => import('../pages/auth/Register'))
const Dashboard = lazy(() => import('../pages/Dashboard'))
const Business = lazy(() => import('../pages/Business'))
const Keywords = lazy(() => import('../pages/Keywords'))
const Ranking = lazy(() => import('../pages/Ranking'))
const Competitors = lazy(() => import('../pages/Competitors'))
const Reports = lazy(() => import('../pages/Reports'))
const Predictions = lazy(() => import('../pages/Predictions'))
const Settings = lazy(() => import('../pages/Settings'))
const Profile = lazy(() => import('../pages/Profile'))

const AppRoutes = () => {
    return (
        <Suspense fallback={<p className="p-6">Loading…</p>}><Routes>
            {/* Public Auth Routes */}
            <Route element={<AuthLayout />}>
                <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
                <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
            </Route>

            {/* Protected Routes */}
            <Route element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/business" element={<Business />} />
                <Route path="/keywords" element={<Keywords />} />
                <Route path="/ranking" element={<Ranking />} />
                <Route path="/competitors" element={<Competitors />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/predictions" element={<Predictions />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/profile" element={<Profile />} />
            </Route>
            <Route path="*" element={<main className="p-8">Page not found. <a href="/">Return home</a></main>} />
        </Routes></Suspense>
    )
}

export default AppRoutes
