import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      // Corrigido para navegar para a rota de login correta após o logout
      navigate('/login'); 
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      // Opcional: Mostrar uma mensagem de erro ao usuário
    }
  };

  return (
    <div>
      <header>
        <h1>Painel Administrativo</h1>
        <nav>
          {/* Links de navegação podem ser adicionados aqui */}
        </nav>
        <button onClick={handleLogout}>Sair</button>
      </header>
      <main>
        <Outlet /> {/* Onde o conteúdo da rota filha (ex: Dashboard) será renderizado */}
      </main>
    </div>
  );
}
