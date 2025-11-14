import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../firebase/AuthContext'; // Importa o hook que criamos

interface ProtectedRouteProps {
  allowedRoles: Array<'analyst' | 'supervisor' | 'admin'>;
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { currentUser, loading } = useAuth();

  if (loading) {
    // Enquanto carrega a informação do usuário, pode-se mostrar um spinner
    return (
        <div className="flex justify-center items-center h-screen">
            <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-indigo-500"></div>
        </div>
    );
  }

  if (!currentUser) {
    // Se não há usuário logado, redireciona para a página de login
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(currentUser.role as any)) {
    // Se o usuário logado não tem a permissão necessária, redireciona
    // Poderíamos ter uma página de "Acesso Negado" aqui
    console.warn(`Acesso negado para o usuário com role: ${currentUser.role}`);
    return <Navigate to="/login" replace />;
  }

  // Se o usuário está logado e tem a permissão, renderiza o conteúdo da rota
  return <Outlet />;
}
