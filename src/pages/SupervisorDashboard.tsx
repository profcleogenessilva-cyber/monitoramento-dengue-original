
import { useState, useEffect, useCallback, FC, ReactNode } from 'react';
import { AlertTriangle, Calendar, Filter, FileText, CheckCircle2, Clock, Users } from 'lucide-react';
import { db } from '../firebase/config';
import { collection, getDocs, doc, updateDoc, Timestamp, query, orderBy } from 'firebase/firestore';
import { toast } from 'react-toastify';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { ClusteredMap } from '../components/ClusteredMap';

// --- TIPOS ---
type UserData = {
  full_name: string;
  phone_number: string;
};

type DengueReport = {
  id: string;
  photo_url: string;
  latitude: number;
  longitude: number;
  status: 'pending' | 'in_progress' | 'resolved';
  createdAt: Timestamp;
  user_id: string;
  cpf: string;
  user?: UserData;
};

// --- COMPONENTES AUXILIARES ---
interface StatCardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  colorClass: string;
}

const StatCard: FC<StatCardProps> = ({ title, value, icon, colorClass }) => (
  <div className="bg-white p-4 rounded-lg shadow-sm flex items-center">
    <div className={`rounded-md p-3 ${colorClass}`}>{icon}</div>
    <div className="ml-4">
      <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
      <dd className="text-xl font-semibold text-gray-900">{value}</dd>
    </div>
  </div>
);

const getStatusDetails = (status: DengueReport['status']) => {
  switch (status) {
    case 'pending': return { text: 'Pendente', color: 'bg-red-100 text-red-800' };
    case 'in_progress': return { text: 'Em Análise', color: 'bg-yellow-100 text-yellow-800' };
    case 'resolved': return { text: 'Resolvido', color: 'bg-green-100 text-green-800' };
  }
};

// --- COMPONENTE PRINCIPAL ---
export function SupervisorDashboard() {
  const [reports, setReports] = useState<DengueReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const usersSnapshot = await getDocs(collection(db, "users"));
      const usersMap = new Map<string, UserData>();
      usersSnapshot.forEach(doc => {
        usersMap.set(doc.id, doc.data() as UserData);
      });

      const reportsQuery = query(collection(db, "dengue_reports"), orderBy("createdAt", "desc"));
      const reportsSnapshot = await getDocs(reportsQuery);
      
      const reportsData = reportsSnapshot.docs.map(doc => {
        const data = doc.data() as Omit<DengueReport, 'id'>;
        return {
          ...data,
          id: doc.id,
          user: usersMap.get(data.user_id)
        } as DengueReport;
      });

      setReports(reportsData);
    } catch (error) {
      console.error('Erro ao buscar denúncias:', error);
      toast.error('Erro ao carregar as denúncias');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const filteredReports = reports.filter(report => {
    const reportDate = report.createdAt.toDate();
    const matchesStatus = selectedStatus === 'all' || report.status === selectedStatus;
    
    let adjustedEndDate = null;
    if (endDate) {
      adjustedEndDate = new Date(endDate);
      adjustedEndDate.setHours(23, 59, 59, 999);
    }

    const matchesDate = (!startDate || reportDate >= startDate) && (!adjustedEndDate || reportDate <= adjustedEndDate);
    return matchesStatus && matchesDate;
  });

  const stats = {
    total: filteredReports.length,
    pending: filteredReports.filter(r => r.status === 'pending').length,
    inProgress: filteredReports.filter(r => r.status === 'in_progress').length,
    resolved: filteredReports.filter(r => r.status === 'resolved').length,
  };

  const handleStatusChange = async (reportId: string, newStatus: DengueReport['status']) => {
    try {
      const reportRef = doc(db, "dengue_reports", reportId);
      await updateDoc(reportRef, { status: newStatus });
      
      setReports(prevReports => 
        prevReports.map(r => r.id === reportId ? { ...r, status: newStatus } : r)
      );
      toast.success('Status atualizado com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar o status.');
    }
  };

  const generateReport = () => {
    try {
      let csv = 'ID Denúncia,Nome do Denunciante,CPF,Telefone,Data da Denúncia,Status,Latitude,Longitude\n';
      filteredReports.forEach(report => {
        const row = [
          report.id,
          report.user?.full_name?.replace(/,/g, '') || 'Não identificado',
          report.cpf || 'N/A',
          report.user?.phone_number || 'N/A',
          report.createdAt.toDate().toLocaleString('pt-BR'),
          getStatusDetails(report.status).text,
          report.latitude,
          report.longitude
        ];
        csv += row.join(',') + '\n';
      });

      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `relatorio_denuncias_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast.error('Erro ao gerar o relatório');
    }
  };

  const mapReports = filteredReports.map(report => ({
    id: report.id,
    photo_url: report.photo_url,
    status: report.status,
    createdAt: report.createdAt,
    location: {
      latitude: report.latitude,
      longitude: report.longitude,
    },
    user: report.user ? {
      full_name: report.user.full_name,
      phone: report.user.phone_number,
    } : null,
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total de Denúncias" value={stats.total} icon={<Users className="h-6 w-6 text-blue-600" />} colorClass="bg-blue-100" />
        <StatCard title="Pendentes" value={stats.pending} icon={<AlertTriangle className="h-6 w-6 text-red-600" />} colorClass="bg-red-100" />
        <StatCard title="Em Análise" value={stats.inProgress} icon={<Clock className="h-6 w-6 text-yellow-600" />} colorClass="bg-yellow-100" />
        <StatCard title="Resolvidas" value={stats.resolved} icon={<CheckCircle2 className="h-6 w-6 text-green-600" />} colorClass="bg-green-100" />
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-gray-500" />
                    <DatePicker selected={startDate} onChange={date => setStartDate(date)} selectsStart startDate={startDate} endDate={endDate} placeholderText="Data Inicial" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:w-auto" />
                    <DatePicker selected={endDate} onChange={date => setEndDate(date)} selectsEnd startDate={startDate} endDate={endDate} minDate={startDate} placeholderText="Data Final" className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:w-auto" />
                </div>
                <div className="flex items-center space-x-2">
                    <Filter className="h-5 w-5 text-gray-500" />
                    <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                        <option value="all">Todos os Status</option>
                        <option value="pending">Pendentes</option>
                        <option value="in_progress">Em Análise</option>
                        <option value="resolved">Resolvidos</option>
                    </select>
                </div>
            </div>
            <button onClick={generateReport} className="flex items-center px-4 py-2 bg-green-600 text-white font-medium rounded-md hover:bg-green-700 transition-colors">
                <FileText className="h-5 w-5 mr-2" />
                Exportar CSV
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-4 rounded-lg shadow-sm">
          <div className="h-[600px] rounded-lg overflow-hidden">
            <ClusteredMap reports={mapReports} onImageClick={photoUrl => setSelectedImage(photoUrl)} />
          </div>
        </div>
        <div className="lg:col-span-1 bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Lista de Denúncias</h3>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: "600px" }}>
            <ul className="divide-y divide-gray-200">
              {filteredReports.map(report => (
                <li key={report.id} className="p-4 hover:bg-gray-50">
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">ID: #{report.id.slice(0, 6)}...</span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusDetails(report.status).color}`}>{getStatusDetails(report.status).text}</span>
                    </div>
                    <p className="text-sm text-gray-500">Data: {report.createdAt.toDate().toLocaleString('pt-BR')}</p>
                    <p className="text-sm text-gray-500">Denunciante: {report.user?.full_name || 'Não identificado'}</p>
                    <div className="flex items-center justify-between pt-2">
                        <button onClick={() => setSelectedImage(report.photo_url)} className="text-sm text-blue-600 hover:text-blue-800 font-medium">Ver Foto</button>
                        <select value={report.status} onChange={e => handleStatusChange(report.id, e.target.value as DengueReport['status'])} className="text-sm rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                          <option value="pending">Pendente</option>
                          <option value="in_progress">Em Análise</option>
                          <option value="resolved">Resolvido</option>
                        </select>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={() => setSelectedImage(null)}>
          <div className="bg-white p-2 rounded-lg max-w-2xl max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <img src={selectedImage} alt="Foto da denúncia" className="w-full h-auto rounded" />
            <button onClick={() => setSelectedImage(null)} className="mt-4 w-full px-4 py-2 bg-gray-700 text-white font-bold rounded-md hover:bg-gray-800 transition-colors">Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}
