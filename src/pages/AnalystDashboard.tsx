import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, Calendar, Filter, FileText, LogOut } from 'lucide-react';
import { supabase } from '../supabase/config'; // <<< PONTO CRÍTICO: USA SUPABASE
import { toast } from 'react-toastify';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { ClusteredMap } from '../components/ClusteredMap';
import { useNavigate } from 'react-router-dom';

// --- TIPOS INICIAIS (E INCORRETOS PARA O MAPA) ---
type UserData = {
  full_name: string;
  phone_number: string; // <-- O tipo que causa o erro no mapa
};

type DengueReport = {
  id: string;
  photo_url: string;
  latitude: number;
  longitude: number;
  status: 'pending' | 'in_progress' | 'resolved';
  created_at: string;
  user_id: string;
  user: UserData | null;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-red-100 text-red-800';
    case 'in_progress': return 'bg-yellow-100 text-yellow-800';
    case 'resolved': return 'bg-green-100 text-green-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

export function AnalystDashboard() {
  const [reports, setReports] = useState<DengueReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const navigate = useNavigate();

  const fetchUserData = async (userId: string): Promise<UserData | null> => {
    if (!userId) return null;
    const { data, error } = await supabase.from('users').select('full_name, phone_number').eq('id', userId).single();
    if (error) {
      console.error(`Erro ao buscar usuário ${userId}:`, error);
      return null;
    }
    return data as UserData;
  };

  const fetchReports = useCallback(async () => {
    setLoading(true);
    const { data: reportsData, error: reportsError } = await supabase.from('dengue_reports').select('*').order('created_at', { ascending: false });
    if (reportsError) {
      toast.error('Erro ao carregar as denúncias');
      console.error('Erro:', reportsError);
      setLoading(false);
      return;
    }

    const enrichedReports = await Promise.all(reportsData.map(async (report) => {
      const user = await fetchUserData(report.user_id);
      return { ...report, user };
    }));

    setReports(enrichedReports);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const filteredReports = reports.filter(report => {
    const matchesStatus = selectedStatus === 'all' || report.status === selectedStatus;
    const reportDate = new Date(report.created_at);
    const finalEndDate = endDate ? new Date(new Date(endDate).setHours(23, 59, 59, 999)) : null;
    const matchesDateRange = (!startDate || reportDate >= startDate) && (!finalEndDate || reportDate <= finalEndDate);
    return matchesStatus && matchesDateRange;
  });

  useEffect(() => {
    setStats({ total: filteredReports.length, pending: filteredReports.filter(r => r.status === 'pending').length, inProgress: filteredReports.filter(r => r.status === 'in_progress').length, resolved: filteredReports.filter(r => r.status === 'resolved').length });
  }, [filteredReports]);

  const handleStatusChange = async (reportId: string, newStatus: 'pending' | 'in_progress' | 'resolved') => {
    const { error } = await supabase.from('dengue_reports').update({ status: newStatus }).eq('id', reportId);
    if (error) {
      toast.error('Erro ao atualizar o status');
    } else {
      await fetchReports();
      toast.success('Status atualizado com sucesso!');
    }
  };

  const generateReport = () => { /* ... */ };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error('Não foi possível fazer o logout.');
    } else {
      toast.success('Logout realizado com sucesso!');
      navigate('/admin-portal/login');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;
  }
  
  const reportsForMap = filteredReports.map(r => ({ ...r, location: { latitude: r.latitude, longitude: r.longitude }, createdAt: new Date(r.created_at), user: { ...r.user, phone: r.user?.phone_number || '' } }));

  return (
    <div className="p-6 space-y-6 min-h-screen bg-gray-50">
      <header className="flex justify-between items-center pb-4 border-b"><h1 className="text-3xl font-bold">Painel do Analista</h1><button onClick={handleLogout} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"><LogOut size={18} /> Sair</button></header>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">{/* Stats */}
          <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="flex-shrink-0"><div className="bg-blue-100 rounded-md p-3"><FileText className="h-6 w-6 text-blue-600" /></div></div><div className="ml-5 w-0 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Total</dt><dd className="text-2xl font-semibold text-gray-900">{stats.total}</dd></dl></div></div></div>
          <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="flex-shrink-0"><div className="bg-red-100 rounded-md p-3"><AlertTriangle className="h-6 w-6 text-red-600" /></div></div><div className="ml-5 w-0 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Pendentes</dt><dd className="text-2xl font-semibold text-gray-900">{stats.pending}</dd></dl></div></div></div>
          <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="flex-shrink-0"><div className="bg-yellow-100 rounded-md p-3"><AlertTriangle className="h-6 w-6 text-yellow-600" /></div></div><div className="ml-5 w-0 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Em Análise</dt><dd className="text-2xl font-semibold text-gray-900">{stats.inProgress}</dd></dl></div></div></div>
          <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="flex-shrink-0"><div className="bg-green-100 rounded-md p-3"><AlertTriangle className="h-6 w-6 text-green-600" /></div></div><div className="ml-5 w-0 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Resolvidas</dt><dd className="text-2xl font-semibold text-gray-900">{stats.resolved}</dd></dl></div></div></div>
      </div>
      <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><Filter /><select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)}><option value="all">Todos</option><option value="pending">Pendentes</option><option value="in_progress">Em Análise</option><option value="resolved">Resolvidos</option></select><Calendar /><DatePicker selected={startDate} onChange={date => setStartDate(date)} /><DatePicker selected={endDate} onChange={date => setEndDate(date)} /></div><button onClick={generateReport}><FileText />Exportar</button></div></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-4 rounded-lg shadow-sm border"><div className="h-[600px]"><ClusteredMap reports={reportsForMap} onImageClick={url => setSelectedImage(url)} /></div></div>
        <div className="lg:col-span-1"><ul className="divide-y bg-white rounded-lg shadow-sm border max-h-[600px] overflow-y-auto">{filteredReports.length > 0 ? filteredReports.map(report => (<li key={report.id} className="p-4 hover:bg-gray-50"><div className="flex items-center justify-between"><span className="font-medium">ID: #{report.id.slice(0, 4)}</span><span className={getStatusColor(report.status)}>{report.status}</span></div><p>Data: {new Date(report.created_at).toLocaleString()}</p><p>Denunciante: {report.user?.full_name || 'Anônimo'}</p><button onClick={() => setSelectedImage(report.photo_url)}>Ver Foto</button><select value={report.status} onChange={e => handleStatusChange(report.id, e.target.value as any)}><option value="pending">Pendente</option><option value="in_progress">Em Análise</option><option value="resolved">Resolvido</option></select></li>)) : <p>Nenhuma denúncia.</p>}</ul></div>
      </div>
      {selectedImage && <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center" onClick={() => setSelectedImage(null)}><div className="bg-white p-4"><img src={selectedImage} alt="Denúncia" className="max-w-full max-h-[80vh]"/></div></div>}
    </div>
  );
}
