import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles: string[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading, userRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div>Carregando...</div>; // Ou um spinner/loading component
  }

  if (!user) {
    // Corrigido para redirecionar para a rota de login correta
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!userRole || !allowedRoles.includes(userRole)) {
    // Redireciona para uma página de "não autorizado" ou de volta para o login
    return <Navigate to="/login" state={{ from: location, error: "unauthorized" }} replace />;
  }

  return children;
}
