
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './firebase/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { HomePage } from './pages/HomePage';
import { Login } from './pages/Login';
import { CitizenReport } from './pages/CitizenReport';
import { AdminLayout } from './layouts/AdminLayout';

// Importando TODOS os painéis
import { AdminDashboard } from './pages/AdminDashboard';
import { AnalystDashboard } from './pages/AnalystDashboard'; 
import { SupervisorDashboard } from './pages/SupervisorDashboard';

import { NotFound } from './firebase/NotFound';

export function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Rotas Públicas */}
        <Route path="/" element={<HomePage />} />
        <Route path="/denuncia" element={<CitizenReport />} />
        <Route path="/login" element={<Login />} />

        {/* --- ROTAS ADMINISTRATIVAS PROTEGIDAS --- */}
        {/* O AdminLayout agora protege todas as rotas filhas */}
        <Route path="/admin" element={<AdminLayout />}>
          {/* Redirecionamento da rota base /admin */}
          <Route index element={<Navigate to="dashboard" replace />} />
          
          {/* Rotas para cada painel */}
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="analyst" element={<AnalystDashboard />} />
          <Route path="supervisor" element={<SupervisorDashboard />} />
        </Route>
        
        {/* Página não encontrada */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ToastContainer position="bottom-right" autoClose={3000} hideProgressBar={false} />
    </AuthProvider>
  );
}
