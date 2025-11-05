import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AdminLayout() {
  // Corrigido para usar `signOut` em vez de `logout`
  const { signOut } = useAuth(); 
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login'); 
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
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
        <Outlet /> 
      </main>
    </div>
  );
}
