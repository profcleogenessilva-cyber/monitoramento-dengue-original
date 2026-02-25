import { useState, useEffect, useRef } from 'react';
import { Eye, LogOut, FileText, Activity, TrendingUp, Filter, Calendar, X, AlertTriangle, ChevronDown } from 'lucide-react';
import { db, auth } from '../firebase/config';
import { 
  collection, 
  getDocs, 
  query, 
  orderBy, 
  Timestamp, 
  onSnapshot,
  doc,
  updateDoc,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import DatePicker, { registerLocale } from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { ClusteredMap } from '../components/ClusteredMap';
import ptBR from 'date-fns/locale/pt-BR';
import { LatLngExpression } from 'leaflet';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

registerLocale('pt-BR', ptBR);

// --- TIPOS ---
type DengueReport = { id: string; photo_url: string; latitude: number; longitude: number; status: 'pending' | 'in_progress' | 'resolved'; createdAt: Timestamp; cpf: string; full_name: string; phone_number: string; };
type MapReport = { id: string; photo_url: string; location: { latitude: number; longitude: number; }; status: string; createdAt: Timestamp; user: { full_name: string; phone: string; } | null; };
type AnalystAction = { id: string; actor_id: string; report_id: string; action: string; created_at: Timestamp; analyst_email?: string; };

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'text-xs font-medium px-2.5 py-0.5 rounded-full bg-red-100 text-red-800';
    case 'in_progress': return 'text-xs font-medium px-2.5 py-0.5 rounded-full bg-yellow-100 text-yellow-800';
    case 'resolved': return 'text-xs font-medium px-2.5 py-0.5 rounded-full bg-green-100 text-green-800';
    default: return 'text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800';
  }
};

export function SupervisorDashboard() {
  const [reports, setReports] = useState<DengueReport[]>([]);
  const [analystActions, setAnalystActions] = useState<AnalystAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'activity'>('overview');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const navigate = useNavigate();
  const [mapCenter, setMapCenter] = useState<LatLngExpression>([-15.94693, -48.26116]);
  const [mapZoom, setMapZoom] = useState<number>(14);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setLoading(true);
    const setupListeners = async () => {
      try {
        const usersSnapshot = await getDocs(collection(db, "users"));
        const userDetailsMap = new Map(usersSnapshot.docs.map(doc => [doc.id, { email: doc.data().email, role: doc.data().role }]));

        const reportsUnsubscribe = onSnapshot(query(collection(db, 'dengue_reports'), orderBy('createdAt', 'desc')), (snapshot) => {
          setReports(snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as DengueReport[]);
          if (loading) setLoading(false);
        }, () => {
            toast.error('Erro de permissão ao carregar denúncias.');
            setLoading(false);
        });

        const actionsUnsubscribe = onSnapshot(query(collection(db, 'report_actions'), orderBy('created_at', 'desc')), (snapshot) => {
          const allActions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
          
          const filteredActions = allActions
            .filter(action => userDetailsMap.get(action.actor_id)?.role === 'analyst')
            .map(action => ({
              ...action,
              analyst_email: userDetailsMap.get(action.actor_id)?.email || 'Email desconhecido'
            }) as AnalystAction);

          setAnalystActions(filteredActions);
        }, () => {
          toast.error('Erro de permissão ao carregar atividades dos analistas.');
        });

        return () => { reportsUnsubscribe(); actionsUnsubscribe(); };
      } catch (error) {
        toast.error('Erro crítico ao configurar a busca de dados.');
        setLoading(false);
      }
    };
    const unsubscribePromise = setupListeners();
    return () => { unsubscribePromise.then(unsub => unsub && unsub()); };
  }, []);

  const filteredReports = reports.filter(report => {
    const matchesStatus = selectedStatus === 'all' || report.status === selectedStatus;
    if (!report.createdAt) return matchesStatus;

    const reportDate = report.createdAt.toDate();
    let matchesDate = true;

    if (startDate || endDate) {
        const effectiveStartDate = startDate ? new Date(startDate) : null;
        const effectiveEndDate = endDate ? new Date(endDate) : (startDate ? new Date(startDate) : null);

        if (effectiveStartDate) effectiveStartDate.setHours(0, 0, 0, 0);
        if (effectiveEndDate) effectiveEndDate.setHours(23, 59, 59, 999);

        if (effectiveStartDate && effectiveEndDate) {
            matchesDate = reportDate >= effectiveStartDate && reportDate <= effectiveEndDate;
        } else if (effectiveStartDate) {
            matchesDate = reportDate >= effectiveStartDate;
        } else if (effectiveEndDate) {
            matchesDate = reportDate <= effectiveEndDate;
        }
    }
    
    return matchesStatus && matchesDate;
  });

  useEffect(() => {
    setStats({ 
      total: filteredReports.length, 
      pending: filteredReports.filter(r => r.status === 'pending').length, 
      inProgress: filteredReports.filter(r => r.status === 'in_progress').length, 
      resolved: filteredReports.filter(r => r.status === 'resolved').length 
    });
  }, [filteredReports]);
  
  const handleStatusChange = async (reportId: string, newStatus: 'pending' | 'in_progress' | 'resolved') => {
    const user = auth.currentUser;
    if (!user) { toast.error("Autenticação necessária."); return; }
    const originalReport = reports.find(r => r.id === reportId);
    if (!originalReport || originalReport.status === newStatus) return;
    try {
      await updateDoc(doc(db, 'dengue_reports', reportId), { status: newStatus });
      await addDoc(collection(db, "report_actions"), { 
        actor_id: user.uid, 
        report_id: reportId, 
        action: `Status alterado de '${originalReport.status}' para '${newStatus}'`, 
        created_at: serverTimestamp() 
      });
      toast.success('Status atualizado e ação registrada!');
    } catch (error) { toast.error('Erro ao atualizar status.'); }
  };

  const generateReport = (format: 'csv' | 'pdf') => {
    setIsExportMenuOpen(false);
    if (!startDate || !endDate) {
      toast.error('Por favor, selecione um intervalo de datas para gerar o relatório.');
      return;
    }
    if (format === 'csv') exportCSV();
    else if (format === 'pdf') exportPDF();
  };

  const exportCSV = () => {
    const headers = ['CPF', 'Nome Completo', 'Telefone', 'Data', 'Status'];
    const rows = filteredReports.map(report => 
      [report.cpf, report.full_name, report.phone_number, report.createdAt.toDate().toLocaleString('pt-BR'), report.status].join(',')
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows].join('\n');
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "relatorio_dengue.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const tableColumn = ["CPF", "Nome Completo", "Telefone", "Data", "Status"];
    const tableRows = filteredReports.map(report => [
        report.cpf,
        report.full_name,
        report.phone_number,
        report.createdAt.toDate().toLocaleString('pt-BR'),
        report.status,
    ]);

    doc.text("Relatório de Denúncias de Dengue", 14, 15);
    autoTable(doc, { 
      startY: 20,
      head: [tableColumn],
      body: tableRows 
    });
    doc.save("relatorio_dengue.pdf");
  };

  const handleLogout = () => { auth.signOut().then(() => navigate('/login')).catch(() => toast.error('Erro ao sair.')); };
  
  const reportsForMap: MapReport[] = filteredReports
    .filter(r => r.latitude && r.longitude)
    .map(r => ({ 
      id: r.id, 
      photo_url: r.photo_url, 
      status: r.status, 
      createdAt: r.createdAt, 
      location: { latitude: r.latitude, longitude: r.longitude }, 
      user: { full_name: r.full_name, phone: r.phone_number } 
    }));

  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;

  return (
    <div className="p-6 space-y-6 min-h-screen bg-gray-50">
      <header className="flex justify-between items-center pb-4 border-b"><h1 className="text-3xl font-bold">Painel do Supervisor</h1><button onClick={handleLogout} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"><LogOut size={18} /> Sair</button></header>
      <div className="border-b border-gray-200"><nav className="-mb-px flex space-x-8"><button onClick={() => setActiveTab('overview')} className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'overview' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><FileText className="mr-2 h-5 w-5" />Visão Geral</button><button onClick={() => setActiveTab('activity')} className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'activity' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><Activity className="mr-2 h-5 w-5" />Atividade dos Analistas</button></nav></div>

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="p-3 bg-blue-100 rounded-md"><FileText className="h-6 w-6 text-blue-600"/></div><div className="ml-5 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Total</dt><dd className="text-2xl font-semibold text-gray-900">{stats.total}</dd></dl></div></div></div>
            <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="p-3 bg-red-100 rounded-md"><AlertTriangle className="h-6 w-6 text-red-600"/></div><div className="ml-5 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Pendentes</dt><dd className="text-2xl font-semibold text-gray-900">{stats.pending}</dd></dl></div></div></div>
            <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="p-3 bg-yellow-100 rounded-md"><AlertTriangle className="h-6 w-6 text-yellow-600"/></div><div className="ml-5 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Em Análise</dt><dd className="text-2xl font-semibold text-gray-900">{stats.inProgress}</dd></dl></div></div></div>
            <div className="bg-white p-6 rounded-lg shadow-sm border"><div className="flex items-center"><div className="p-3 bg-green-100 rounded-md"><TrendingUp className="h-6 w-6 text-green-600"/></div><div className="ml-5 flex-1"><dl><dt className="text-sm font-medium text-gray-500 truncate">Resolvidas</dt><dd className="text-2xl font-semibold text-gray-900">{stats.resolved}</dd></dl></div></div></div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2"><Filter size={16}/><select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="text-sm rounded border-gray-300"><option value="all">Todos Status</option><option value="pending">Pendentes</option><option value="in_progress">Em Análise</option><option value="resolved">Resolvidos</option></select></div>
              <div className="flex items-center gap-2"><Calendar size={16}/><DatePicker selected={startDate} onChange={date => setStartDate(date)} placeholderText="Data de início" locale="pt-BR" dateFormat="P" className="text-sm rounded border-gray-300 w-32"/></div>
              <div className="flex items-center gap-2"><Calendar size={16}/><DatePicker selected={endDate} onChange={date => setEndDate(date)} placeholderText="Data de fim" locale="pt-BR" dateFormat="P" className="text-sm rounded border-gray-300 w-32"/></div>
              <button onClick={() => { setStartDate(null); setEndDate(null); setSelectedStatus('all'); }} className="flex items-center gap-1 text-sm text-gray-600 hover:text-red-600"><X size={14}/>Limpar</button>
              <div className="flex-grow"></div>
              <div ref={exportMenuRef} className="relative inline-block text-left">
                <button type="button" onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} className="inline-flex justify-center w-full rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                  Exportar <ChevronDown className="-mr-1 ml-2 h-5 w-5" />
                </button>
                {isExportMenuOpen && (
                  <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none z-10">
                    <div className="py-1">
                      <button onClick={() => generateReport('csv')} className="text-gray-700 block w-full text-left px-4 py-2 text-sm hover:bg-gray-100">Exportar para CSV</button>
                      <button onClick={() => generateReport('pdf')} className="text-gray-700 block w-full text-left px-4 py-2 text-sm hover:bg-gray-100">Exportar para PDF</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-4 rounded-lg shadow-sm border"><div className="h-[600px]"><ClusteredMap key={JSON.stringify(reportsForMap)} reports={reportsForMap} onImageClick={url => setSelectedImage(url)} onStatusChange={handleStatusChange} mapCenter={mapCenter} setMapCenter={setMapCenter} mapZoom={mapZoom} setMapZoom={setMapZoom} /></div></div>
            <div className="lg:col-span-1"><ul className="divide-y bg-white rounded-lg shadow-sm border max-h-[600px] overflow-y-auto">{filteredReports.length > 0 ? filteredReports.map(report => (<li key={report.id} className="p-4 hover:bg-gray-50 space-y-2"><div className="flex items-center justify-between"><p className="font-semibold">CPF: {report.cpf || 'N/A'}</p><span className={getStatusColor(report.status)}>{report.status}</span></div><p className="text-sm">Telefone: {report.phone_number || 'N/A'}</p><p className="text-sm">Denunciante: {report.full_name || 'N/A'}</p><p className="text-xs">Data: {report.createdAt.toDate().toLocaleString('pt-BR')}</p><div className="flex items-center justify-between mt-2"><button onClick={() => setSelectedImage(report.photo_url)} className="flex items-center gap-1 text-sm text-blue-600"><Eye size={14}/>Ver Foto</button><select value={report.status} onChange={e => handleStatusChange(report.id, e.target.value as any)} className="text-sm rounded border-gray-300"><option value="pending">Pendente</option><option value="in_progress">Em Análise</option><option value="resolved">Resolvido</option></select></div></li>)) : <li className="p-4 text-center text-gray-500">Nenhuma denúncia.</li>}</ul></div>
          </div>
        </>
      )}

      {activeTab === 'activity' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">{
            analystActions.length > 0 ? analystActions.map(action => (
              <li key={action.id} className="p-4">
                <p className="text-sm font-medium text-gray-900">Analista: {action.analyst_email}</p>
                <p className="text-sm text-gray-500">Ação: {action.action}</p>
                <p className="text-sm text-gray-500">Caso ID: {action.report_id.substring(0, 7)}...</p>
                <p className="text-xs text-gray-400 mt-1">{action.created_at?.toDate().toLocaleString('pt-BR')}</p>
              </li>
            )) : <li className="p-4 text-center text-gray-500">Nenhuma atividade registrada.</li>
          }</ul>
        </div>
      )}

      {selectedImage && <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]" onClick={() => setSelectedImage(null)}><div className="bg-white p-2 rounded-lg shadow-xl"><img src={selectedImage} alt="Denúncia" className="max-w-full max-h-[90vh]"/></div></div>}
    </div>
  );
}
