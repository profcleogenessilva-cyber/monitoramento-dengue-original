import { useState, useEffect, useCallback } from 'react';
import { Users, UserPlus, Edit2, Trash2, Search, History, LogOut, ChevronDown, ChevronUp } from 'lucide-react';
import { db, functions, auth } from '../firebase/config';
import { collection, getDocs, query, where, orderBy, DocumentData } from 'firebase/firestore';
import { httpsCallable, HttpsCallableResult } from 'firebase/functions';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';

// --- TIPOS ---
type UserRole = 'analyst' | 'supervisor';
type User = { id: string; role: UserRole; full_name: string; email: string; createdAt: string; };
type DengueReport = { id: string; cpf: string; phone_number: string; [key: string]: any; };
type UserAction = {
  id: string;
  actor_id: string;
  report_id: string;
  action: string;
  created_at: string;
  actor_email?: string;
  report_details?: { cpf: string; phone_number: string; };
};

// --- ESQUEMAS DE VALIDAÇÃO ---
const userCreationSchema = z.object({
  full_name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('Email inválido'),
  role: z.enum(['analyst', 'supervisor'], { message: 'Função inválida' }),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});

const userUpdateSchema = z.object({
  full_name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  role: z.enum(['analyst', 'supervisor'], { message: 'Função inválida' }),
});

export function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [userActions, setUserActions] = useState<UserAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({ full_name: '', email: '', role: 'analyst' as UserRole, password: '' });
  const [activeTab, setActiveTab] = useState<'users' | 'actions'>('users');
  const [expandedActionId, setExpandedActionId] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchUsers = useCallback(async () => {
    try {
      const q = query(collection(db, 'users'), where('role', 'in', ['analyst', 'supervisor']), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const usersData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setUsers(usersData);
      return usersData;
    } catch (error) {
      toast.error('Erro ao carregar usuários');
      return [];
    }
  }, []);

  const fetchReports = useCallback(async () => {
    try {
        const querySnapshot = await getDocs(collection(db, 'dengue_reports'));
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DengueReport));
    } catch (error) {
        toast.error('Erro ao carregar denúncias para o histórico');
        return [];
    }
  }, []);

  const fetchUserActions = useCallback(async (usersData: User[], reportsData: DengueReport[]) => {
    try {
      const userEmailMap = new Map(usersData.map(user => [user.id, user.email]));
      const reportDetailsMap = new Map(reportsData.map(report => [report.id, { cpf: report.cpf, phone_number: report.phone_number }]));
      
      const q = query(collection(db, 'report_actions'), orderBy('created_at', 'desc'));
      const querySnapshot = await getDocs(q);
      const actionsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          actor_id: data.actor_id, 
          report_id: data.report_id, 
          action: data.action, 
          created_at: data.created_at.toDate().toISOString(), 
          actor_email: userEmailMap.get(data.actor_id) || 'Email desconhecido',
          report_details: reportDetailsMap.get(data.report_id)
        };
      });
      setUserActions(actionsData as UserAction[]);
    } catch (error) {
      console.error(error)
      toast.error('Erro ao carregar histórico de ações');
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const usersData = await fetchUsers();
      const reportsData = await fetchReports();
      await fetchUserActions(usersData, reportsData);
      setLoading(false);
    };
    loadData();
  }, [fetchUsers, fetchUserActions, fetchReports]);
  
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationResult = userCreationSchema.safeParse(formData);
    if (!validationResult.success) {
      toast.error(validationResult.error.errors.map(e => e.message).join('\n'));
      return;
    }

    try {
      const createUserFn = httpsCallable(functions, 'createuser');
      const result = await createUserFn(formData) as HttpsCallableResult<{ user: User }>;
      const newUser = result.data.user;
      
      setUsers(currentUsers => [newUser, ...currentUsers]);

      toast.success('Usuário criado com sucesso!');
      setShowAddModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Erro ao criar usuário');
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    const updateData = { full_name: formData.full_name, role: formData.role };
    const validationResult = userUpdateSchema.safeParse(updateData);
    if (!validationResult.success) {
      toast.error(validationResult.error.errors.map(e => e.message).join('\n'));
      return;
    }

    try {
      const updateUserFn = httpsCallable(functions, 'updateuser');
      const result = await updateUserFn({ ...updateData, uid: selectedUser.id }) as HttpsCallableResult<{ user: Partial<User> }>;
      const updatedUserData = result.data.user;

      setUsers(currentUsers => 
        currentUsers.map(user => 
          user.id === selectedUser.id ? { ...user, ...updatedUserData } : user
        )
      );

      toast.success('Usuário atualizado com sucesso!');
      setShowEditModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Erro ao atualizar usuário');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir? A ação não pode ser desfeita.')) return;
    try {
        const deleteUserFn = httpsCallable(functions, 'deleteuser');
        await deleteUserFn({ uid: userId });
        
        setUsers(currentUsers => currentUsers.filter(user => user.id !== userId));

        toast.success('Usuário excluído com sucesso!');
    } catch (error: any) {
        toast.error(error.message || 'Erro ao excluir usuário');
    }
  };

  const handleLogout = async () => { 
    auth.signOut().then(() => navigate('/login')).catch(() => toast.error('Erro ao sair.')); 
  };

  const filteredUsers = users.filter(user => 
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;
  }

  return (
    <div className="p-6 space-y-6 min-h-screen bg-gray-50">
      <header className="flex justify-between items-center pb-4 border-b"><h1 className="text-3xl font-bold">Painel do Administrador</h1><button onClick={handleLogout} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"><LogOut size={18} /> Sair</button></header>
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button onClick={() => setActiveTab('users')} className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'users' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><Users className="mr-2 h-5 w-5" />Usuários</button>
          <button onClick={() => setActiveTab('actions')} className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'actions' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><History className="mr-2 h-5 w-5" />Histórico</button>
        </nav>
      </div>

      {activeTab === 'users' ? (
        <>
          <div className="flex justify-between items-center">
            <div className="relative"><Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Buscar usuários..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"/></div>
            <button onClick={() => { setFormData({ full_name: '', email: '', role: 'analyst', password: '' }); setShowAddModal(true); }} className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"><UserPlus className="h-5 w-5 mr-2" />Adicionar</button>
          </div>
          <div className="bg-white shadow overflow-hidden sm:rounded-md"><ul className="divide-y divide-gray-200">{filteredUsers.map((user) => (<li key={user.id}><div className="px-4 py-4 flex items-center justify-between sm:px-6"><div className="flex items-center"><div className="ml-4"><div className="text-sm font-medium text-gray-900">{user.full_name}</div><div className="text-sm text-gray-500">{user.email}</div><div className="text-sm text-gray-500 capitalize">{user.role}</div></div></div><div className="flex items-center space-x-4"><button onClick={() => { setSelectedUser(user); setFormData({ full_name: user.full_name || '', email: user.email || '', role: user.role, password: '' }); setShowEditModal(true);}} className="text-blue-600 hover:text-blue-900"><Edit2 className="h-5 w-5" /></button><button onClick={() => handleDeleteUser(user.id)} className="text-red-600 hover:text-red-900"><Trash2 className="h-5 w-5" /></button></div></div></li>))}</ul></div>
        </>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6"><h3 className="text-lg leading-6 font-medium text-gray-900">Histórico de Ações</h3><p className="mt-1 max-w-2xl text-sm text-gray-500">Registro detalhado de todas as ações.</p></div>
            <div className="border-t border-gray-200"><ul className="divide-y divide-gray-200">{userActions.map((action) => (<li key={action.id} className="px-4 py-4 sm:px-6"><div className="flex items-center justify-between"><div><p className="text-sm"><span className="font-medium text-gray-900">Usuário:</span> {action.actor_email}</p><p className="text-sm"><span className="font-medium text-gray-900">Ação:</span> {action.action}</p><p className="text-sm"><span className="font-medium text-gray-900">Caso ID:</span> {action.report_id?.substring(0, 7)}...</p></div><div className="flex items-center space-x-4"><span className="text-sm text-gray-500 whitespace-nowrap">{new Date(action.created_at).toLocaleString('pt-BR')}</span>{action.report_details && (<button onClick={() => setExpandedActionId(expandedActionId === action.id ? null : action.id)} className="flex items-center text-sm text-blue-600 hover:text-blue-800">{expandedActionId === action.id ? 'Ocultar' : 'Detalhes'}{expandedActionId === action.id ? <ChevronUp className="h-4 w-4 ml-1" /> : <ChevronDown className="h-4 w-4 ml-1" />}</button>)}</div></div>{expandedActionId === action.id && action.report_details && (<div className="mt-3 pt-3 border-t border-gray-200"><p className="text-sm font-medium text-gray-800">Detalhes da Denúncia Original:</p><p className="text-sm text-gray-600"><span className="font-semibold">CPF:</span> {action.report_details.cpf}</p><p className="text-sm text-gray-600"><span className="font-semibold">Telefone:</span> {action.report_details.phone_number}</p></div>)}</li>))}</ul></div>
        </div>
      )}

      {showAddModal && (<div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50"><div className="bg-white rounded-lg p-6 max-w-md w-full"><h3 className="text-lg font-medium text-gray-900 mb-4">Adicionar Usuário</h3><form onSubmit={handleAddUser} className="space-y-4"><div><label className="block text-sm font-medium text-gray-700">Nome</label><input type="text" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"/></div><div><label className="block text-sm font-medium text-gray-700">Email</label><input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"/></div><div><label className="block text-sm font-medium text-gray-700">Função</label><select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"><option value="analyst">Analista</option><option value="supervisor">Supervisor</option></select></div><div><label className="block text-sm font-medium text-gray-700">Senha</label><input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"/></div><div className="flex justify-end space-x-4 mt-4"><button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md">Cancelar</button><button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md">Adicionar</button></div></form></div></div>)}
      {showEditModal && selectedUser && (<div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50"><div className="bg-white rounded-lg p-6 max-w-md w-full"><h3 className="text-lg font-medium text-gray-900 mb-4">Editar Usuário</h3><form onSubmit={handleEditUser} className="space-y-4"><div><label className="block text-sm font-medium text-gray-700">Nome</label><input type="text" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"/></div><div><label className="block text-sm font-medium text-gray-700">Email</label><input type="email" value={formData.email} disabled className="mt-1 block w-full bg-gray-100 rounded-md border-gray-300 shadow-sm" /></div><div><label className="block text-sm font-medium text-gray-700">Função</label><select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"><option value="analyst">Analista</option><option value="supervisor">Supervisor</option></select></div><div className="flex justify-end space-x-4 mt-4"><button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md">Cancelar</button><button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md">Salvar</button></div></form></div></div>)}
    </div>
  );
}
