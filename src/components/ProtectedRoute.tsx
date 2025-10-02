import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

type ProtectedRouteProps = {
  children: React.ReactNode;
  allowedRoles: string[];
};

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading, userRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div>Carregando...</div>; // Ou um componente de spinner
  }

  if (!user) {
    return <Navigate to="/admin-portal/login" state={{ from: location }} replace />;
  }

  if (userRole && !allowedRoles.includes(userRole)) {
    // O usuário está logado, mas não tem a função correta. Redireciona para uma página de acesso negado ou para o dashboard principal.
    return <Navigate to="/admin-portal/dashboard/analyst" replace />;
  }

  return children;
}
