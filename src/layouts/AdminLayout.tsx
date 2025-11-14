
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../firebase/AuthContext';

export function AdminLayout() {
  const { currentUser, loading } = useAuth();

  // Enquanto a informação do usuário está carregando, mostra um indicador
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Se o carregamento terminou e não há usuário, ou o usuário não tem uma função de acesso,
  // redireciona para a página de login.
  if (!currentUser || !['admin', 'analyst', 'supervisor'].includes(currentUser.role)) {
    return <Navigate to="/login" replace />;
  }

  // Se o usuário está autenticado e autorizado, renderiza as rotas filhas (dashboard, etc.)
  return <Outlet />;
}
