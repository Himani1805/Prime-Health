import { lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ToastContainer } from 'react-toastify';

import Login from './pages/Login';
import RegisterHospital from './pages/RegisterHospital';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import { can } from './utils/roles';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Patients = lazy(() => import('./pages/Patients'));
const Appointments = lazy(() => import('./pages/Appointments'));
const Prescriptions = lazy(() => import('./pages/Prescriptions'));
const Staff = lazy(() => import('./pages/Staff'));

const RoleRoute = ({ action }) => {
  const { user } = useSelector((state) => state.auth);
  return can(user, action) ? <Outlet /> : <Navigate to="/dashboard" replace />;
};

function App() {
  return (
    <Router>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register-hospital" element={<RegisterHospital />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route element={<PrivateRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard/patients" element={<Patients />} />
              <Route path="/dashboard/prescriptions" element={<Prescriptions />} />
              <Route element={<RoleRoute action="viewAppointments" />}>
                <Route path="/dashboard/appointments" element={<Appointments />} />
              </Route>
              <Route element={<RoleRoute action="manageStaff" />}>
                <Route path="/dashboard/staff" element={<Staff />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
    </Router>
  );
}

export default App;
