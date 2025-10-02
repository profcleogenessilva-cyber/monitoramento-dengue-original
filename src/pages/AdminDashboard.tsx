import { useState, useEffect } from 'react';
import {
  Users, UserPlus, Edit2, Trash2, Search, History
} from 'lucide-react';
import { toast } from 'react-toastify';
import { z } from 'zod';

// Firebase imports
import { db } from '../lib/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  orderBy,
  Timestamp,
  getDoc
} from 'firebase/firestore';

// NOTE: User creation and deletion requires a backend function (e.g., Firebase Cloud Functions)
// for security reasons. The code below simulates the frontend part of this process.

// --- Types ---
type User = {
  id: string;
  role: 'analyst' | 'supervisor' | 'admin' | 'citizen';
  full_name: string;
  email: string;
  createdAt: Timestamp;
};

type UserAction = {
  id: string;
  actorId: string;
  action: string;
  reportId: string;
  createdAt: Timestamp;
  actorName?: string; // To be populated after fetching
};

// --- Validation Schema ---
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
    role: 'analyst' as 'analyst' | 'supervisor',
    password: ''
  });
  const [activeTab, setActiveTab] = useState<'users' | 'actions'>('users');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      await Promise.all([fetchUsers(), fetchUserActions()]);
      setLoading(false);
    };
    fetchData();
  }, []);

  const fetchUsers = async () => {
    try {
      const usersRef = collection(db, 'users');
      const q = query(
        usersRef, 
        where('role', 'in', ['analyst', 'supervisor']),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const usersList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as User));
      setUsers(usersList);
    } catch (error) {
      console.error('Erro ao buscar usuários:', error);
      toast.error('Erro ao carregar usuários.');
    }
  };

  const fetchUserActions = async () => {
    try {
      const actionsRef = collection(db, 'report_actions');
      const q = query(actionsRef, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);

      const actionsList = await Promise.all(querySnapshot.docs.map(async (actionDoc) => {
        const actionData = actionDoc.data() as Omit<UserAction, 'id'>;
        const action: UserAction = {
          id: actionDoc.id,
          ...actionData,
          actorName: 'Carregando...'
        };

        if (actionData.actorId) {
          const userDocRef = doc(db, 'users', actionData.actorId);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const userData = userDoc.data() as { full_name?: string };
            action.actorName = userData.full_name || 'Usuário Desconhecido';
          } else {
            action.actorName = 'Usuário Excluído';
          }
        } else {
          action.actorName = 'Ação do Sistema';
        }
        return action;
      }));

      setUserActions(actionsList);
    } catch (error) {
      console.error('Erro ao buscar histórico de ações:', error);
      toast.error('Erro ao carregar histórico de ações.');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = userSchema.safeParse(formData);
    if (!validation.success) {
      toast.error(validation.error.errors.map(e => e.message).join('\n'));
      return;
    }

    toast.info('Funcionalidade de adicionar usuário requer backend (Firebase Functions).');
    // TODO: Implement a Firebase Function to create a user.
    // 1. Call the function with email, password, and role.
    // 2. The function uses Firebase Admin SDK to create the user in Auth.
    // 3. The function then creates a corresponding document in Firestore 'users' collection.
    console.log('Simulando criação de usuário:', formData);
    setShowAddModal(false);
    setFormData({ full_name: '', email: '', role: 'analyst', password: '' });
    // await fetchUsers(); // Refresh list after implementation
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    const updateData = {
      full_name: formData.full_name,
      role: formData.role,
    };

    try {
      const userDocRef = doc(db, 'users', selectedUser.id);
      await updateDoc(userDocRef, updateData);
      toast.success('Usuário atualizado com sucesso!');
      setShowEditModal(false);
      setSelectedUser(null);
      await fetchUsers(); // Refresh the list
    } catch (error: any) {
      console.error('Erro ao atualizar usuário:', error);
      toast.error(error.message || 'Erro ao atualizar usuário.');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Tem certeza que deseja excluir este usuário? A ação é irreversível.')) return;

    toast.warn('A exclusão completa (Auth + Firestore) requer backend (Firebase Functions).');
    try {
      // This only deletes the Firestore document, not the Auth user.
      await deleteDoc(doc(db, 'users', userId));
      toast.success('Documento do usuário excluído do Firestore!');
      await fetchUsers(); // Refresh the list
    } catch (error: any) {
      console.error('Erro ao excluir documento do usuário:', error);
      toast.error(error.message || 'Erro ao excluir usuário do Firestore.');
    }
    // TODO: Implement a Firebase Function to delete the user from Firebase Auth.
  };

  const filteredUsers = users.filter(user =>
    user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;
  }

  return (
    <div className="space-y-6">
        <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
                <button onClick={() => setActiveTab('users')} className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'users' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                    <Users className="mr-2 h-5 w-5" /> Usuários
                </button>
                <button onClick={() => setActiveTab('actions')} className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'actions' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                    <History className="mr-2 h-5 w-5" /> Histórico de Ações
                </button>
            </nav>
        </div>

        {activeTab === 'users' ? (
            <>
                <div className="flex justify-between items-center">
                    <div className="relative">
                        <Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input type="text" placeholder="Buscar usuários..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 pr-4 py-2 border border-gray-300 rounded-md"/>
                    </div>
                    <button onClick={() => setShowAddModal(true)} className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700">
                        <UserPlus className="h-5 w-5 mr-2" /> Adicionar Usuário
                    </button>
                </div>
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                    <ul className="divide-y divide-gray-200">
                        {filteredUsers.map((user) => (
                            <li key={user.id}>
                                <div className="px-4 py-4 flex items-center justify-between sm:px-6">
                                    <div className="ml-4">
                                        <div className="text-sm font-medium text-gray-900">{user.full_name}</div>
                                        <div className="text-sm text-gray-500">{user.email}</div>
                                        <div className="text-sm text-gray-500 capitalize">{user.role}</div>
                                    </div>
                                    <div className="flex items-center space-x-4">
                                        <button onClick={() => { setSelectedUser(user); setFormData({ full_name: user.full_name, email: user.email, role: user.role as any, password: '' }); setShowEditModal(true); }} className="text-blue-600 hover:text-blue-900"><Edit2 className="h-5 w-5" /></button>
                                        <button onClick={() => handleDeleteUser(user.id)} className="text-red-600 hover:text-red-900"><Trash2 className="h-5 w-5" /></button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </>
        ) : (
            <div className="bg-white shadow overflow-hidden sm:rounded-lg">
                <div className="px-4 py-5 sm:px-6"><h3 className="text-lg leading-6 font-medium text-gray-900">Histórico de Ações</h3></div>
                <div className="border-t border-gray-200">
                    <ul className="divide-y divide-gray-200">
                        {userActions.map((action) => (
                            <li key={action.id} className="px-4 py-4 sm:px-6">
                                <p className="text-sm font-medium text-gray-900">{action.actorName}</p>
                                <p className="text-sm text-gray-500">Ação: {action.action}</p>
                                <p className="text-sm text-gray-500">Denúncia ID: {action.reportId}</p>
                                <p className="text-sm text-gray-500">{new Date(action.createdAt.toDate()).toLocaleString()}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        )}

        {/* Add/Edit Modals would go here, they are complex and need careful state management */}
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
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Função</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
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
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div className="flex justify-end space-x-4 mt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                >
                  Adicionar
                </button>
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
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  disabled
                  className="mt-1 block w-full rounded-md border-gray-300 bg-gray-100 shadow-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Função</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="analyst">Analista</option>
                  <option value="supervisor">Supervisor</option>
                </select>
              </div>
              <div className="flex justify-end space-x-4 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedUser(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
