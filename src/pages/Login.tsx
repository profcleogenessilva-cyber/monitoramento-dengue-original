import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { db } from '../lib/firebase'; // Import Firestore database
import { doc, getDoc } from 'firebase/firestore'; // Import Firestore functions

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn, signOut } = useAuth(); // signOut might be needed if role check fails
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
      // 1. Sign in with Firebase Auth
      const { user, error: authError } = await signIn(email, password);
      
      if (authError || !user) {
        // Map common Firebase auth errors to user-friendly messages
        if (authError?.code === 'auth/user-not-found' || authError?.code === 'auth/wrong-password' || authError?.code === 'auth/invalid-credential') {
          throw new Error('Email ou senha incorretos.');
        }
        throw new Error(authError?.message || 'Erro ao realizar login. Por favor, tente novamente.');
      }

      // 2. Fetch user role from Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        await signOut(); // Sign out user if they don't have a profile
        throw new Error('Usuário não encontrado no sistema.');
      }

      const userData = userDocSnap.data();
      const userRole = userData.role;
      
      if (!userRole) {
        await signOut();
        throw new Error('Erro ao verificar permissões do usuário.');
      }

      // 3. Check role and redirect
      if (!['analyst', 'supervisor', 'admin'].includes(userRole)) {
        await signOut();
        throw new Error('Você não tem permissão para acessar o sistema.');
      }

      const roleRoutes = {
        analyst: '/admin-portal/dashboard/analyst',
        supervisor: '/admin-portal/dashboard/supervisor',
        admin: '/admin-portal/dashboard/admin'
      };

      navigate(roleRoutes[userRole as keyof typeof roleRoutes]);
      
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
