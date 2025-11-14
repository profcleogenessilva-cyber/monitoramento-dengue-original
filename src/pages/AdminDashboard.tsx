import { useState, useEffect, useCallback } from 'react';
import { 
  Users, 
  UserPlus, 
  Edit2, 
  Trash2, 
  Search,
  History
} from 'lucide-react';
import { db, functions } from '../firebase/config';
import { collection, getDocs, doc, updateDoc, query, where, orderBy } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { toast } from 'react-toastify';
import { z } from 'zod';

// --- TIPOS ---
type UserRole = 'analyst' | 'supervisor';

type User = {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  createdAt: string; 
};

type UserAction = {
  id: string;
  actor_id: string;
  action: string;
  created_at: string;
  actor_name?: string; // Nome do usuário que realizou a ação
};

// --- ESQUEMA DE VALIDAÇÃO ---
const userSchema = z.object({
  full_name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('Email inválido'),
  role: z.enum(['analyst', 'supervisor'], { message: 'Função inválida' }),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});

export function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [userActions, setUserActions] = useState<UserAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    role: 'analyst' as UserRole,
    password: ''
  });
  const [activeTab, setActiveTab] = useState<'users' | 'actions'>('users');

  const fetchUsers = useCallback(async () => {
    try {
      const q = query(
        collection(db, 'users'), 
        where('role', 'in', ['analyst', 'supervisor']),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const usersData = querySnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      } as User));
      setUsers(usersData);
      return usersData;
    } catch (error) {
      console.error('Erro ao buscar usuários:', error);
      toast.error('Erro ao carregar usuários');
      return [];
    }
  }, []);

  const fetchUserActions = useCallback(async (usersData: User[]) => {
    try {
      // Cria um mapa de ID de usuário para nome para evitar buscas repetidas
      const userMap = new Map(usersData.map(user => [user.id, user.full_name]));

      const q = query(collection(db, 'report_actions'), orderBy('created_at', 'desc'));
      const querySnapshot = await getDocs(q);
      const actionsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          actor_id: data.actor_id,
          action: data.action,
          created_at: data.created_at.toDate().toISOString(),
          actor_name: userMap.get(data.actor_id) || 'Usuário Desconhecido'
        } as UserAction;
      });
      setUserActions(actionsData);
    } catch (error) {
      console.error('Erro ao buscar ações:', error);
      toast.error('Erro ao carregar histórico de ações');
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const usersData = await fetchUsers();
      await fetchUserActions(usersData);
      setLoading(false);
    };
    loadData();
  }, [fetchUsers, fetchUserActions]);
  
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationResult = userSchema.safeParse(formData);
    if (!validationResult.success) {
      toast.error(validationResult.error.errors.map(e => e.message).join('\n'));
      return;
    }

    try {
      const createUser = httpsCallable(functions, 'createuser');
      await createUser(formData);
      toast.success('Usuário criado com sucesso!');
      setShowAddModal(false);
      fetchUsers(); // Re-fetch users
    } catch (error: any) {
      console.error('Erro ao criar usuário:', error);
      toast.error(error.message || 'Erro ao criar usuário');
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    const { password, email, ...updateData } = formData;
    const updateSchema = userSchema.omit({ password: true, email: true });
    const validationResult = updateSchema.safeParse(updateData);
    if (!validationResult.success) {
      toast.error(validationResult.error.errors.map(e => e.message).join('\n'));
      return;
    }

    try {
      const userRef = doc(db, 'users', selectedUser.id);
      await updateDoc(userRef, { 
        full_name: formData.full_name, 
        role: formData.role 
      });
      toast.success('Usuário atualizado com sucesso!');
      setShowEditModal(false);
      fetchUsers(); // Re-fetch users
    } catch (error: any) {
      console.error('Erro ao atualizar usuário:', error);
      toast.error(error.message || 'Erro ao atualizar usuário');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.')) return;
    try {
        const deleteUser = httpsCallable(functions, 'deleteuser');
        await deleteUser({ uid: userId });
        toast.success('Usuário excluído com sucesso!');
        fetchUsers(); // Re-fetch users
    } catch (error: any) {
        console.error('Erro ao excluir usuário:', error);
        toast.error(error.message || 'Erro ao excluir usuário');
    }
  };

  const filteredUsers = users.filter(user => 
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('users')}
            className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'users' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            <Users className="mr-2 h-5 w-5" />
            Usuários
          </button>
          <button
            onClick={() => setActiveTab('actions')}
            className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'actions' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            <History className="mr-2 h-5 w-5" />
            Histórico de Ações
          </button>
        </nav>
      </div>

      {activeTab === 'users' ? (
        <>
          <div className="flex justify-between items-center">
            <div className="relative">
              <Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar usuários..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <button
              onClick={() => {
                setFormData({ full_name: '', email: '', role: 'analyst', password: '' });
                setShowAddModal(true);
              }}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <UserPlus className="h-5 w-5 mr-2" />
              Adicionar Usuário
            </button>
          </div>

          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <li key={user.id}>
                  <div className="px-4 py-4 flex items-center justify-between sm:px-6">
                    <div className="flex items-center">
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.full_name}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                        <div className="text-sm text-gray-500 capitalize">{user.role}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setFormData({
                            full_name: user.full_name || '',
                            email: user.email || '',
                            role: user.role,
                            password: ''
                          });
                          setShowEditModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Edit2 className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Histórico de Ações</h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">Registro de ações realizadas no sistema.</p>
          </div>
          <div className="border-t border-gray-200">
            <ul className="divide-y divide-gray-200">
              {userActions.map((action) => (
                <li key={action.id} className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{action.actor_name}</p>
                      <p className="text-sm text-gray-500">{action.action}</p>
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(action.created_at).toLocaleString()}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Adicionar Novo Usuário</h3>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nome Completo</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Função</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                >
                  <option value="analyst">Analista</option>
                  <option value="supervisor">Supervisor</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Senha</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                />
              </div>
              <div className="flex justify-end space-x-4 mt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md">Cancelar</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md">Adicionar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Editar Usuário</h3>
            <form onSubmit={handleEditUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nome Completo</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input type="email" value={formData.email} disabled className="mt-1 block w-full bg-gray-100 rounded-md border-gray-300 shadow-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Função</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                >
                  <option value="analyst">Analista</option>
                  <option value="supervisor">Supervisor</option>
                </select>
              </div>
              <div className="flex justify-end space-x-4 mt-4">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md">Cancelar</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
