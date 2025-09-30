import { useState, useEffect } from 'react';
import { AlertTriangle, Calendar, Filter, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'react-toastify';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { ClusteredMap } from '../components/ClusteredMap';

type DengueReport = {
  id: string;
  photo_url: string;
  latitude: number;
  longitude: number;
  status: string;
  created_at: string;
  user: {
    full_name: string;
    phone: string;
  } | null;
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
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0
  });

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    const filteredStats = {
      total: filteredReports.length,
      pending: filteredReports.filter(r => r.status === 'pending').length,
      inProgress: filteredReports.filter(r => r.status === 'in_progress').length,
      resolved: filteredReports.filter(r => r.status === 'resolved').length
    };
    setStats(filteredStats);
  }, [reports, selectedStatus, startDate, endDate]);

  const getPhotoUrl = (url: string) => {
    if (url.startsWith('http')) return url;
    return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/dengue-photos/${url}`;
  };

  const fetchReports = async () => {
    try {
      const { data: reportsData, error: reportsError } = await supabase
        .from('dengue_reports')
        .select(`
          id,
          photo_url,
          latitude,
          longitude,
          status,
          created_at,
          user:user_id (
            full_name,
            phone
          )
        `)
        .order('created_at', { ascending: false });

      if (reportsError) throw reportsError;
      setReports(reportsData || []);
    } catch (error) {
      console.error('Erro ao buscar denúncias:', error);
      toast.error('Erro ao carregar as denúncias');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reportId: string, newStatus: string) => {
    try {
      const { error: updateError } = await supabase
        .from('dengue_reports')
        .update({ status: newStatus })
        .eq('id', reportId);

      if (updateError) throw updateError;

      const { error: actionError } = await supabase
        .from('report_actions')
        .insert([{
          report_id: reportId,
          action: newStatus === 'in_progress' ? 'review' : 'resolve',
          notes: `Status alterado para ${newStatus}`
        }]);

      if (actionError) throw actionError;

      await fetchReports();
      toast.success('Status atualizado com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar o status');
    }
  };

  const generateReport = () => {
    try {
      let csv = 'Denunciante,Data da Denúncia,Status Atual,Latitude,Longitude\n';

      filteredReports.forEach(report => {
        const row = [
          report.user?.full_name || 'Anônimo',
          new Date(report.created_at).toLocaleString(),
          report.status === 'pending' ? 'Pendente' :
            report.status === 'in_progress' ? 'Em Análise' : 'Resolvido',
          report.latitude,
          report.longitude
        ];
        csv += row.join(',') + '\n';
      });

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `relatorio_denuncias_${new Date().toISOString()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast.error('Erro ao gerar o relatório');
    }
  };

  const filteredReports = reports.filter(report => {
    const matchesStatus = selectedStatus === 'all' || report.status === selectedStatus;
    const reportDate = new Date(report.created_at);
    const matchesDateRange = (!startDate || reportDate >= startDate) &&
                           (!endDate || reportDate <= endDate);
    return matchesStatus && matchesDateRange;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="bg-red-100 rounded-md p-3">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total de Denúncias</dt>
                <dd className="text-lg font-semibold text-gray-900">{stats.total}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="bg-red-100 rounded-md p-3">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Pendentes</dt>
                <dd className="text-lg font-semibold text-gray-900">{stats.pending}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="bg-yellow-100 rounded-md p-3">
                <AlertTriangle className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Em Análise</dt>
                <dd className="text-lg font-semibold text-gray-900">{stats.inProgress}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="bg-green-100 rounded-md p-3">
                <AlertTriangle className="h-6 w-6 text-green-600" />
              </div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Resolvidas</dt>
                <dd className="text-lg font-semibold text-gray-900">{stats.resolved}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-gray-500" />
              <DatePicker
                selected={startDate}
                onChange={(date) => setStartDate(date)}
                selectsStart
                startDate={startDate}
                endDate={endDate}
                placeholderText="Data Inicial"
                className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
              <DatePicker
                selected={endDate}
                onChange={(date) => setEndDate(date)}
                selectsEnd
                startDate={startDate}
                endDate={endDate}
                minDate={startDate}
                placeholderText="Data Final"
                className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Filter className="h-5 w-5 text-gray-500" />
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              >
                <option value="all">Todos os Status</option>
                <option value="pending">Pendentes</option>
                <option value="in_progress">Em Análise</option>
                <option value="resolved">Resolvidos</option>
              </select>
            </div>
          </div>

          <button
            onClick={generateReport}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            <FileText className="h-5 w-5 mr-2" />
            Exportar Relatório
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="h-[600px] rounded-lg overflow-hidden">
              <ClusteredMap
                reports={filteredReports}
                onImageClick={(photoUrl) => setSelectedImage(photoUrl)}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                Lista de Denúncias
              </h3>
            </div>
            <div className="overflow-y-auto" style={{ maxHeight: "600px" }}>
              <ul className="divide-y divide-gray-200">
                {filteredReports.map((report) => (
                  <li key={report.id} className="p-4 hover:bg-gray-50">
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">
                          Denúncia #{report.id.slice(0, 8)}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(report.status)}`}>
                          {report.status === 'pending' ? 'Pendente' :
                           report.status === 'in_progress' ? 'Em Análise' : 'Resolvido'}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500">
                        Data: {new Date(report.created_at).toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-500">
                        Denunciante: {report.user?.full_name || 'Anônimo'}
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => setSelectedImage(getPhotoUrl(report.photo_url))}
                          className="text-sm text-blue-600 hover:text-blue-800"
                        >
                          Ver Foto
                        </button>
                        <select
                          value={report.status}
                          onChange={(e) => handleStatusChange(report.id, e.target.value)}
                          className="text-sm rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        >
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
      </div>

      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center" style={{ zIndex: 9999 }}>
          <div className="bg-white p-4 rounded-lg max-w-2xl max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <img src={selectedImage} alt="Foto da denúncia" className="w-full h-auto" />
            <button
              onClick={() => setSelectedImage(null)}
              className="mt-4 w-full px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}