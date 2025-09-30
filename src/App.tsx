import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'leaflet/dist/leaflet.css';

import { AuthProvider } from './contexts/AuthContext';
import { CitizenReport } from './pages/CitizenReport';
import { AnalystDashboard } from './pages/AnalystDashboard';
import { SupervisorDashboard } from './pages/SupervisorDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { Login } from './pages/Login';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminLayout } from './layouts/AdminLayout';
import { HomePage } from './pages/HomePage';
import { AdminPortal } from './pages/AdminPortal';

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Portal Público de Denúncias */}
          <Route path="/" element={<HomePage />} />
          <Route path="/denuncia" element={<CitizenReport />} />
          
          {/* Portal Administrativo - Domínio Separado */}
          <Route path="/admin-portal">
            <Route index element={<AdminPortal />} />
            <Route path="login" element={<Login />} />
            
            {/* Rotas Protegidas */}
            <Route path="dashboard">
              <Route
                path="analyst"
                element={
                  <ProtectedRoute allowedRoles={['analyst', 'supervisor', 'admin']}>
                    <AdminLayout>
                      <AnalystDashboard />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="supervisor"
                element={
                  <ProtectedRoute allowedRoles={['supervisor', 'admin']}>
                    <AdminLayout>
                      <SupervisorDashboard />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminLayout>
                      <AdminDashboard />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
            </Route>
          </Route>

          {/* Redirecionar URLs antigas */}
          <Route path="/portal/*" element={<Navigate to="/admin-portal" replace />} />
        </Routes>
        <ToastContainer position="top-right" />
      </AuthProvider>
    </Router>
  );
}