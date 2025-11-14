
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './firebase/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { HomePage } from './pages/HomePage';
import { Login } from './pages/Login';
import { CitizenReport } from './pages/CitizenReport';
import { AdminLayout } from './layouts/AdminLayout';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminUsers } from './pages/AdminUsers'; 
import { NotFound } from './firebase/NotFound';

export function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Rotas Públicas */}
        <Route path="/" element={<HomePage />} />
        <Route path="/denuncia" element={<CitizenReport />} />

        {/* Rota de Login Pública */}
        <Route path="/login" element={<Login />} />

        {/* Rotas Privadas de Admin (protegidas pelo AdminLayout) */}
        <Route path="/admin" element={<AdminLayout />}>
          {/* A rota /admin redireciona para /admin/dashboard */}
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
        </Route>
        
        {/* Página não encontrada */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ToastContainer position="bottom-right" autoClose={3000} hideProgressBar={false} />
    </AuthProvider>
  );
}
