import { useState, useEffect } from 'react';
import { AlertTriangle, Calendar, Filter, FileText } from 'lucide-react';
import { toast } from 'react-toastify';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";

import { ClusteredMap } from '../components/ClusteredMap';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import {
  collection,
  query,
  orderBy,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  addDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';

// --- Types matching Firestore structure ---
type DengueReport = {
  id: string;
  photo_url: string;
  location: { latitude: number; longitude: number; };
  status: string;
  createdAt: Timestamp;
  user_id: string;
  user?: { // User data will be populated after fetch
    full_name: string;
    phone: string;
  } | null;
};

type ReportStats = {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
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
  const { user: analystUser } = useAuth(); // Get current analyst
  const [reports, setReports] = useState<DengueReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [stats, setStats] = useState<ReportStats>({ total: 0, pending: 0, inProgress: 0, resolved: 0 });

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      // 1. Fetch all dengue reports
      const reportsRef = collection(db, 'dengue_reports');
      const q = query(reportsRef, orderBy('createdAt', 'desc'));
      const reportsSnapshot = await getDocs(q);
      const reportsData = reportsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DengueReport));

      // 2. Fetch unique user data associated with the reports
      const userIds = [...new Set(reportsData.map(r => r.user_id))];
      const usersData: { [key: string]: any } = {};
      
      // Batch fetch user documents
      const userPromises = userIds.map(id => getDoc(doc(db, 'users', id)));
      const userDocs = await Promise.all(userPromises);

      userDocs.forEach(userDoc => {
        if (userDoc.exists()) {
          usersData[userDoc.id] = userDoc.data();
        }
      });

      // 3. Combine report and user data
      const combinedReports = reportsData.map(report => ({
        ...report,
        user: usersData[report.user_id] ? {
          full_name: usersData[report.user_id].full_name,
          phone: usersData[report.user_id].phone,
        } : null,
      }));

      setReports(combinedReports);

    } catch (error) {
      console.error('Erro ao buscar denúncias:', error);
      toast.error('Erro ao carregar as denúncias');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reportId: string, newStatus: string) => {
    if (!analystUser) {
      toast.error('Você precisa estar logado para realizar esta ação.');
      return;
    }
    try {
      // Update report status in Firestore
      const reportRef = doc(db, 'dengue_reports', reportId);
      await updateDoc(reportRef, { status: newStatus });

      // Log the action in report_actions collection
      await addDoc(collection(db, 'report_actions'), {
        reportId: reportId,
        actorId: analystUser.uid,
        action: newStatus, // e.g., 'in_progress', 'resolved'
        createdAt: serverTimestamp(),
      });

      await fetchReports(); // Refresh data
      toast.success('Status atualizado com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar o status');
    }
  };

  const filteredReports = reports.filter(report => {
    const matchesStatus = selectedStatus === 'all' || report.status === selectedStatus;
    const reportDate = report.createdAt.toDate();
    const matchesDateRange = (!startDate || reportDate >= startDate) && (!endDate || reportDate <= new Date(endDate.setHours(23, 59, 59, 999)));
    return matchesStatus && matchesDateRange;
  });

  useEffect(() => {
    // Recalculate stats whenever filteredReports changes
    const newStats: ReportStats = {
      total: filteredReports.length,
      pending: filteredReports.filter(r => r.status === 'pending').length,
      inProgress: filteredReports.filter(r => r.status === 'in_progress').length,
      resolved: filteredReports.filter(r => r.status === 'resolved').length,
    };
    setStats(newStats);
  }, [filteredReports]);

   const generateReport = () => {
    let csv = 'Denunciante,Data,Status,Latitude,Longitude\n';
    filteredReports.forEach(report => {
      const row = [
        `"${report.user?.full_name || 'Anônimo'}"`,
        report.createdAt.toDate().toLocaleString('pt-BR'),
        report.status,
        report.location.latitude,
        report.location.longitude
      ].join(',');
      csv += row + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_denuncias_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;
  }

  return (
    <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-lg shadow-sm"><h3 className="text-gray-500">Total</h3><p className="text-2xl font-semibold">{stats.total}</p></div>
            <div className="bg-white p-4 rounded-lg shadow-sm"><h3 className="text-gray-500">Pendentes</h3><p className="text-2xl font-semibold">{stats.pending}</p></div>
            <div className="bg-white p-4 rounded-lg shadow-sm"><h3 className="text-gray-500">Em Análise</h3><p className="text-2xl font-semibold">{stats.inProgress}</p></div>
            <div className="bg-white p-4 rounded-lg shadow-sm"><h3 className="text-gray-500">Resolvidas</h3><p className="text-2xl font-semibold">{stats.resolved}</p></div>
        </div>

      <div className="bg-white p-4 rounded-lg shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-gray-500" />
                    <DatePicker selected={startDate} onChange={date => setStartDate(date)} placeholderText="Data Inicial" className="rounded-md border-gray-300 shadow-sm" />
                    <DatePicker selected={endDate} onChange={date => setEndDate(date)} placeholderText="Data Final" className="rounded-md border-gray-300 shadow-sm" />
                </div>
                <div className="flex items-center space-x-2">
                    <Filter className="h-5 w-5 text-gray-500" />
                    <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="rounded-md border-gray-300 shadow-sm">
                        <option value="all">Todos</option>
                        <option value="pending">Pendentes</option>
                        <option value="in_progress">Em Análise</option>
                        <option value="resolved">Resolvidos</option>
                    </select>
                </div>
            </div>
            <button onClick={generateReport} className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
                <FileText className="h-5 w-5 mr-2" /> Exportar CSV
            </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-4 rounded-lg shadow-sm h-[600px]">
            <ClusteredMap reports={filteredReports} onImageClick={setSelectedImage} />
        </div>
        <div className="lg:col-span-1 bg-white rounded-lg shadow-sm overflow-hidden h-[600px] flex flex-col">
            <h3 className="p-4 border-b text-lg font-medium">Denúncias</h3>
            <ul className="divide-y divide-gray-200 overflow-y-auto">
                {filteredReports.map((report) => (
                  <li key={report.id} className="p-4 space-y-2">
                    <div className="flex justify-between items-start">
                        <span className="font-semibold">#{report.id.substring(0, 6)}</span>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(report.status)}`}>{report.status}</span>
                    </div>
                    <p className="text-sm text-gray-600">Por: {report.user?.full_name || 'Anônimo'}</p>
                    <p className="text-sm text-gray-600">Em: {report.createdAt.toDate().toLocaleDateString()}</p>
                    <div className="flex justify-between items-center pt-2">
                        <button onClick={() => setSelectedImage(report.photo_url)} className="text-sm text-blue-600 hover:underline">Ver Foto</button>
                        <select value={report.status} onChange={(e) => handleStatusChange(report.id, e.target.value)} className="text-sm rounded-md border-gray-300">
                            <option value="pending">Pendente</option>
                            <option value="in_progress">Em Análise</option>
                            <option value="resolved">Resolvido</option>
                        </select>
                    </div>
                  </li>
                ))}
            </ul>
        </div>
      </div>

      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={() => setSelectedImage(null)}>
          <div className="bg-white p-4 rounded-lg max-w-xl w-full" onClick={e => e.stopPropagation()}>
            <img src={selectedImage} alt="Foto da denúncia" className="max-h-[80vh] w-auto mx-auto" />
            <button onClick={() => setSelectedImage(null)} className="mt-4 w-full py-2 bg-gray-200 rounded-md">Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}
