
import { useState, useEffect, useCallback } from 'react';
import {
  Users, 
  UserPlus, 
  Edit2, 
  Trash2, 
  Search
} from 'lucide-react';
import { db } from '../firebase/config';
import { collection, getDocs, doc, updateDoc, query, where, orderBy } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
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

// --- ESQUEMA DE VALIDAÇÃO ---
const userSchema = z.object({
  full_name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('Email inválido'),
  role: z.enum(['analyst', 'supervisor'], { message: 'Função inválida' }),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});

// --- TIPO PARA O FORMULÁRIO ---
type FormData = Omit<z.infer<typeof userSchema>, 'password'> & { password?: string };

export function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<FormData>({ full_name: '', email: '', role: 'analyst', password: '' });
  const functions = getFunctions();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const usersQuery = query(collection(db, 'users'), where('role', 'in', ['analyst', 'supervisor']), orderBy('createdAt', 'desc'));
      const usersSnapshot = await getDocs(usersQuery);
      const usersList = usersSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as User));
      setUsers(usersList);

    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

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
      fetchUsers();
    } catch (error: any) {
      console.error('Erro ao criar usuário:', error);
      toast.error(error.message || 'Erro ao criar usuário');
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    const { password, ...updateData } = formData;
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
      fetchUsers();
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
        fetchUsers();
    } catch (error: any) {
        console.error('Erro ao excluir usuário:', error);
        toast.error(error.message || 'Erro ao excluir usuário');
    }
  };

  const filteredUsers = users.filter(user => 
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 space-y-6">
      {loading ? (
        <div className="flex items-center justify-center pt-10"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>
      ) : (
        <>
          <div className="flex justify-between items-center">
            <div className="relative"><Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Buscar usuários..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500" /></div>
            <button onClick={() => { setShowAddModal(true); setFormData({ full_name: '', email: '', role: 'analyst', password: '' }); }} className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"><UserPlus className="h-5 w-5 mr-2" /> Adicionar Usuário</button>
          </div>
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <li key={user.id}>
                  <div className="px-4 py-4 flex items-center justify-between sm:px-6">
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{user.full_name}</p>
                        <p className="text-sm text-gray-500 truncate">{user.email}</p>
                        <p className="text-sm text-gray-500 capitalize">{user.role}</p>
                    </div>
                    <div className="flex items-center space-x-4 ml-4">
                      <button onClick={() => { setSelectedUser(user); setFormData({ full_name: user.full_name, email: user.email, role: user.role, password: '' }); setShowEditModal(true); }} className="text-blue-600 hover:text-blue-900"><Edit2 className="h-5 w-5" /></button>
                      <button onClick={() => handleDeleteUser(user.id)} className="text-red-600 hover:text-red-900"><Trash2 className="h-5 w-5" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* Modais */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50"><div className="bg-white rounded-lg p-6 max-w-md w-full m-4"><h3 className="text-lg font-medium text-gray-900 mb-4">Adicionar Novo Usuário</h3><form onSubmit={handleAddUser} className="space-y-4"><div><label className="block text-sm font-medium text-gray-700">Nome Completo</label><input type="text" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required /></div><div><label className="block text-sm font-medium text-gray-700">Email</label><input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required /></div><div><label className="block text-sm font-medium text-gray-700">Função</label><select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required><option value="analyst">Analista</option><option value="supervisor">Supervisor</option></select></div><div><label className="block text-sm font-medium text-gray-700">Senha</label><input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required /></div><div className="flex justify-end space-x-4 mt-6"><button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md">Cancelar</button><button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md">Adicionar</button></div></form></div></div>
      )}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50"><div className="bg-white rounded-lg p-6 max-w-md w-full m-4"><h3 className="text-lg font-medium text-gray-900 mb-4">Editar Usuário</h3><form onSubmit={handleEditUser} className="space-y-4"><div><label className="block text-sm font-medium text-gray-700">Nome Completo</label><input type="text" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required /></div><div><label className="block text-sm font-medium text-gray-700">Email</label><input type="email" value={formData.email} disabled className="mt-1 block w-full rounded-md border-gray-300 bg-gray-100 shadow-sm" /></div><div><label className="block text-sm font-medium text-gray-700">Função</label><select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required><option value="analyst">Analista</option><option value="supervisor">Supervisor</option></select></div><div className="flex justify-end space-x-4 mt-6"><button type="button" onClick={() => { setShowEditModal(false); setSelectedUser(null); }} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md">Cancelar</button><button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md">Salvar</button></div></form></div></div>
      )}
    </div>
  );
}
