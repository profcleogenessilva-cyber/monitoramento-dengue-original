import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

type ProtectedRouteProps = {
  children: React.ReactNode;
  allowedRoles: string[];
};

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [checkingRole, setCheckingRole] = useState(true);

  useEffect(() => {
    async function checkUserRole() {
      if (!user) {
        setCheckingRole(false);
        return;
      }

      try {
        const { data: userData, error } = await supabase
          .from('users')
          .select('role')
          .eq('auth_id', user.id)
          .single();

        if (error) throw error;
        setUserRole(userData.role);
      } catch (error) {
        console.error('Erro ao verificar role do usuário:', error);
        setUserRole(null);
      } finally {
        setCheckingRole(false);
      }
    }

    checkUserRole();
  }, [user]);

  // Mostra loading enquanto verifica autenticação ou role
  if (loading || checkingRole) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Redireciona para login se não estiver autenticado
  if (!user) {
    return <Navigate to="/admin-portal/login" />;
  }

  // Redireciona para página de acesso negado se não tiver a role necessária
  if (!userRole || !allowedRoles.includes(userRole)) {
    return <Navigate to="/admin-portal" />;
  }

  // Se passou por todas as verificações, renderiza o conteúdo
  return <>{children}</>;
}