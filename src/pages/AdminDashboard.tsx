
import { useAuth } from '../firebase/AuthContext'; // Corrigido o caminho para a pasta contexts
import { AdminUsers } from './AdminUsers';
import { SupervisorDashboard } from './SupervisorDashboard';
import { AnalystDashboard } from './AnalystDashboard';

export function AdminDashboard() {
  const { currentUser } = useAuth(); // Já temos a informação do usuário aqui

  // Se não houver usuário ou função, não renderiza nada (o AdminLayout já protege a rota)
  if (!currentUser) {
    return null;
  }

  // Renderiza o painel correto com base na função do usuário
  switch (currentUser.role) {
    case 'admin':
      return <AdminUsers />; // O painel do Admin é a gestão de usuários
    case 'supervisor':
      return <SupervisorDashboard />;
    case 'analyst':
      return <AnalystDashboard />;
    default:
      // Caso a função seja desconhecida ou 'citizen', não mostra nenhum painel específico
      return <p>Você não tem permissão para ver este painel.</p>;
  }
}
