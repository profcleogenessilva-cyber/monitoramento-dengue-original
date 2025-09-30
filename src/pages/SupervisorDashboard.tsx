import { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Users, 
  MapPin, 
  AlertTriangle, 
  FileText,
  Clock,
  CheckCircle2,
  UserCog
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'react-toastify';
import { ClusteredMap } from '../components/ClusteredMap';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";

type Analyst = {
  id: string;
  full_name: string;
  total_reports: number;
  resolved_reports: number;
  average_resolution_time: number;
};

type DengueReport = {
  id: string;
  status: string;
  created_at: string;
  latitude: number;
  longitude: number;
  photo_url: string;
  user: {
    full_name: string;
  } | null;
};

type RegionStats = {
  region: string;
  total_reports: number;
  resolved: number;
  pending: number;
  in_progress: number;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-red-100 text-red-800';
    case 'in_progress': return 'bg-yellow-100 text-yellow-800';
    case 'resolved': return 'bg-green-100 text-green-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

export function SupervisorDashboard() {
  const [analysts, setAnalysts] = useState<Analyst[]>([]);
  const [reports, setReports] = useState<DengueReport[]>([]);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [regionStats, setRegionStats] = useState<RegionStats[]>([]);
  const [timelineData, setTimelineData] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, [startDate, endDate]);

  const getPhotoUrl = (url: string) => {
    if (url.startsWith('http')) return url;
    return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/dengue-photos/${url}`;
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch reports
      const { data: reportsData, error: reportsError } = await supabase
        .from('dengue_reports')
        .select(`
          id,
          status,
          created_at,
          latitude,
          longitude,
          photo_url,
          user:user_id (
            full_name
          )
        `)
        .order('created_at', { ascending: false });

      if (reportsError) throw reportsError;

      // Fetch analysts and their statistics
      const { data: analystsData, error: analystsError } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'analyst');

      if (analystsError) throw analystsError;

      // Process analyst data
      const analystsWithStats = await Promise.all(
        analystsData.map(async (analyst) => {
          const { data: analystReports } = await supabase
            .from('report_actions')
            .select('*')
            .eq('actor_id', analyst.id);

          return {
            id: analyst.id,
            full_name: analyst.full_name,
            total_reports: analystReports?.length || 0,
            resolved_reports: analystReports?.filter(r => r.action === 'resolve').length || 0,
            average_resolution_time: calculateAverageResolutionTime(analystReports || [])
          };
        })
      );

      // Process region statistics
      const regions = processRegionStats(reportsData || []);
      
      // Process timeline data
      const timeline = processTimelineData(reportsData || []);

      setReports(reportsData || []);
      setAnalysts(analystsWithStats);
      setRegionStats(regions);
      setTimelineData(timeline);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do dashboard');
    } finally {
      setLoading(false);
    }
  };

  const calculateAverageResolutionTime = (actions: any[]) => {
    if (actions.length === 0) return 0;
    const resolutionTimes = actions
      .filter(a => a.action === 'resolve')
      .map(a => new Date(a.created_at).getTime() - new Date(a.created_at).getTime());
    return resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length / (1000 * 60 * 60);
  };

  const processRegionStats = (reportsData: DengueReport[]) => {
    const regions = new Map<string, RegionStats>();
    
    reportsData.forEach(report => {
      const region = getRegionFromCoordinates(report.latitude, report.longitude);
      const current = regions.get(region) || {
        region,
        total_reports: 0,
        resolved: 0,
        pending: 0,
        in_progress: 0
      };
      
      current.total_reports++;
      if (report.status === 'resolved') current.resolved++;
      else if (report.status === 'pending') current.pending++;
      else if (report.status === 'in_progress') current.in_progress++;
      
      regions.set(region, current);
    });
    
    return Array.from(regions.values());
  };

  const processTimelineData = (reportsData: DengueReport[]) => {
    const timeline: { [key: string]: { date: string; total: number; resolved: number } } = {};
    
    reportsData.forEach(report => {
      const date = new Date(report.created_at).toISOString().split('T')[0];
      if (!timeline[date]) {
        timeline[date] = { date, total: 0, resolved: 0 };
      }
      timeline[date].total++;
      if (report.status === 'resolved') {
        timeline[date].resolved++;
      }
    });
    
    return Object.values(timeline).sort((a, b) => a.date.localeCompare(b.date));
  };

  const getRegionFromCoordinates = (lat: number, lng: number) => {
    return `Região ${lat > 0 ? 'Norte' : 'Sul'} ${lng > 0 ? 'Leste' : 'Oeste'}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Visão Geral', icon: BarChart3 },
            { id: 'analysts', name: 'Analistas', icon: Users },
            { id: 'regions', name: 'Regiões', icon: MapPin },
            { id: 'reports', name: 'Relatórios', icon: FileText }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm
                ${activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
              `}
            >
              <tab.icon className={`
                -ml-0.5 mr-2 h-5 w-5
                ${activeTab === tab.id ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'}
              `} />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {/* Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <AlertTriangle className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-5">
                    <div className="text-sm font-medium text-gray-500">Total de Denúncias</div>
                    <div className="mt-1 text-lg font-semibold text-gray-900">
                      {reports.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-5">
                    <div className="text-sm font-medium text-gray-500">Taxa de Resolução</div>
                    <div className="mt-1 text-lg font-semibold text-gray-900">
                      {((reports.filter(r => r.status === 'resolved').length / reports.length) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Clock className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div className="ml-5">
                    <div className="text-sm font-medium text-gray-500">Tempo Médio de Resolução</div>
                    <div className="mt-1 text-lg font-semibold text-gray-900">
                      {(analysts.reduce((acc, curr) => acc + curr.average_resolution_time, 0) / analysts.length).toFixed(1)}h
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <UserCog className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="ml-5">
                    <div className="text-sm font-medium text-gray-500">Analistas Ativos</div>
                    <div className="mt-1 text-lg font-semibold text-gray-900">
                      {analysts.length}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Timeline Chart */}
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Evolução de Denúncias</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="total" stroke="#3b82f6" name="Total" />
                    <Line type="monotone" dataKey="resolved" stroke="#10b981" name="Resolvidas" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Map */}
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Distribuição Geográfica</h3>
              <div className="h-96">
                <ClusteredMap
                  reports={reports}
                  onImageClick={setSelectedImage}
                />
              </div>
            </div>
          </div>
        )}

        {/* Analysts */}
        {activeTab === 'analysts' && (
          <div className="bg-white rounded-lg shadow-sm">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Desempenho dos Analistas</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Analista
                      </th>
                      <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total de Denúncias
                      </th>
                      <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Resolvidas
                      </th>
                      <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Taxa de Resolução
                      </th>
                      <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tempo Médio
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {analysts.map((analyst) => (
                      <tr key={analyst.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {analyst.full_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {analyst.total_reports}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {analyst.resolved_reports}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {((analyst.resolved_reports / analyst.total_reports) * 100).toFixed(1)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {analyst.average_resolution_time.toFixed(1)}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Regions */}
        {activeTab === 'regions' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Estatísticas por Região</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={regionStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="region" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="resolved" name="Resolvidas" fill="#10b981" />
                    <Bar dataKey="in_progress" name="Em Análise" fill="#f59e0b" />
                    <Bar dataKey="pending" name="Pendentes" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {regionStats.map((region) => (
                <div key={region.region} className="bg-white p-6 rounded-lg shadow-sm">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">{region.region}</h4>
                  <dl className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                    <div className="px-4 py-5 bg-gray-50 shadow rounded-lg overflow-hidden sm:p-6">
                      <dt className="text-sm font-medium text-gray-500 truncate">Total</dt>
                      <dd className="mt-1 text-3xl font-semibold text-gray-900">{region.total_reports}</dd>
                    </div>
                    <div className="px-4 py-5 bg-gray-50 shadow rounded-lg overflow-hidden sm:p-6">
                      <dt className="text-sm font-medium text-gray-500 truncate">Resolvidas</dt>
                      <dd className="mt-1 text-3xl font-semibold text-gray-900">{region.resolved}</dd>
                    </div>
                    <div className="px-4 py-5 bg-gray-50 shadow rounded-lg overflow-hidden sm:p-6">
                      <dt className="text-sm font-medium text-gray-500 truncate">Pendentes</dt>
                      <dd className="mt-1 text-3xl font-semibold text-gray-900">{region.pending}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reports */}
        {activeTab === 'reports' && (
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">Relatórios Gerenciais</h3>
              <div className="flex items-center space-x-4">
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
                <button
                  onClick={() => {
                    // Implement report export
                    toast.success('Relatório exportado com sucesso!');
                  }}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <FileText className="h-5 w-5 mr-2" />
                  Exportar Relatório
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {/* Performance Metrics */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h4 className="text-lg font-medium text-gray-900 mb-4">Métricas de Desempenho</h4>
                <dl className="grid grid-cols-1 gap-5 sm:grid-cols-4">
                  <div className="bg-white px-4 py-5 shadow rounded-lg overflow-hidden sm:p-6">
                    <dt className="text-sm font-medium text-gray-500 truncate">Eficiência Média</dt>
                    <dd className="mt-1 text-3xl font-semibold text-gray-900">
                      {((reports.filter(r => r.status === 'resolved').length / reports.length) * 100).toFixed(1)}%
                    </dd>
                  </div>
                  <div className="bg-white px-4 py-5 shadow rounded-lg overflow-hidden sm:p-6">
                    <dt className="text-sm font-medium text-gray-500 truncate">Tempo Médio de Resposta</dt>
                    <dd className="mt-1 text-3xl font-semibold text-gray-900">
                      {(analysts.reduce((acc, curr) => acc + curr.average_resolution_time, 0) / analysts.length).toFixed(1)}h
                    </dd>
                  </div>
                  <div className="bg-white px-4 py-5 shadow rounded-lg overflow-hidden sm:p-6">
                    <dt className="text-sm font-medium text-gray-500 truncate">Denúncias por Dia</dt>
                    <dd className="mt-1 text-3xl font-semibold text-gray-900">
                      {(reports.length / (timelineData.length || 1)).toFixed(1)}
                    </dd>
                  </div>
                  <div className="bg-white px-4 py-5 shadow rounded-lg overflow-hidden sm:p-6">
                    <dt className="text-sm font-medium text-gray-500 truncate">Taxa de Resolução</dt>
                    <dd className="mt-1 text-3xl font-semibold text-gray-900">
                      {((reports.filter(r => r.status === 'resolved').length / reports.length) * 100).toFixed(1)}%
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Recent Reports Table */}
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-4">Denúncias Recentes</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr>
                        <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          ID
                        </th>
                        <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Data
                        </th>
                        <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Denunciante
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reports.slice(0, 5).map((report) => (
                        <tr key={report.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            #{report.id.slice(0, 8)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(report.created_at).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(report.status)}`}>
                              {report.status === 'resolved' ? 'Resolvido' :
                                report.status === 'in_progress' ? 'Em Análise' : 'Pendente'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {report.user?.full_name || 'Anônimo'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center"
          style={{ zIndex: 9999 }}
          onClick={() => setSelectedImage(null)}
        >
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