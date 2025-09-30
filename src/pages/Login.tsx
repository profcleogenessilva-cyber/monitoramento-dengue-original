import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!email.trim() || !password.trim()) {
      setError('Por favor, preencha todos os campos.');
      return;
    }

    if (!email.includes('@')) {
      setError('Por favor, insira um email válido.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // First attempt to sign in
      const { data: authData, error: authError } = await signIn(email, password);
      
      if (authError) {
        console.error('Auth error:', authError);
        if (authError.message?.includes('Invalid login credentials')) {
          throw new Error('Email ou senha incorretos.');
        }
        throw new Error(authError.message || 'Erro ao realizar login. Por favor, tente novamente.');
      }

      if (!authData?.user?.id) {
        throw new Error('Erro ao autenticar usuário.');
      }

      // Then fetch user role with retry logic
      let retries = 3;
      let userData = null;
      let userError = null;

      while (retries > 0 && !userData) {
        const { data, error } = await supabase
          .from('users')
          .select('role')
          .eq('auth_id', authData.user.id)
          .single();

        if (data) {
          userData = data;
          break;
        }

        if (error) {
          userError = error;
          console.error('User role fetch error:', error);
          await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1s before retry
        }

        retries--;
      }

      if (!userData) {
        if (userError?.code === 'PGRST116') {
          throw new Error('Usuário não encontrado no sistema.');
        }
        throw new Error('Erro ao verificar permissões do usuário.');
      }

      if (!['analyst', 'supervisor', 'admin'].includes(userData.role)) {
        throw new Error('Você não tem permissão para acessar o sistema.');
      }

      // Redirect based on role
      const roleRoutes = {
        analyst: '/admin-portal/dashboard/analyst',
        supervisor: '/admin-portal/dashboard/supervisor',
        admin: '/admin-portal/dashboard/admin'
      };

      navigate(roleRoutes[userData.role as keyof typeof roleRoutes]);
      
    } catch (error: any) {
      console.error('Login error:', error);
      setError(error.message || 'Ocorreu um erro ao fazer login. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="text-center text-3xl font-extrabold text-gray-900">
          Login do Sistema
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Portal Administrativo
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl sm:rounded-lg sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-md bg-red-50 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <AlertTriangle className="h-5 w-5 text-red-400" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">{error}</h3>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(''); // Clear error when user types
                  }}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Senha
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(''); // Clear error when user types
                  }}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <Link
              to="/admin-portal"
              className="flex items-center justify-center text-sm text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}