import { useState, useEffect } from 'react';
import {
  BarChart3, Users, MapPin, AlertTriangle, FileText, Clock, CheckCircle2, UserCog
} from 'lucide-react';
import { toast } from 'react-toastify';
import { ClusteredMap } from '../components/ClusteredMap';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar
} from 'recharts';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";

// Firebase imports
import { db } from '../lib/firebase';
import {
  collection, query, where, getDocs, orderBy, Timestamp
} from 'firebase/firestore';

// --- Types matching Firestore structure ---
type Analyst = {
  id: string;
  full_name: string;
  total_reports: number;
  resolved_reports: number;
  average_resolution_time_hours: number;
};

type DengueReport = {
  id: string;
  status: string;
  createdAt: Timestamp;
  location: { latitude: number; longitude: number; };
  photo_url: string;
  user: { full_name: string; } | null;
  user_id: string;
};

type ReportAction = {
  id: string;
  actorId: string;
  reportId: string;
  action: string;
  createdAt: Timestamp;
};

type RegionStats = {
  region: string;
  total_reports: number;
  resolved: number;
  pending: number;
  in_progress: number;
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

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all necessary data in parallel
      const [reportsSnapshot, analystsSnapshot, actionsSnapshot] = await Promise.all([
        getDocs(query(collection(db, 'dengue_reports'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'users'), where('role', '==', 'analyst'))),
        getDocs(collection(db, 'report_actions'))
      ]);

      const reportsData = reportsSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as DengueReport));
      const analystsData = analystsSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      const actionsData = actionsSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as ReportAction));
      
      // Process data in memory
      const analystsWithStats = processAnalystStats(analystsData, actionsData, reportsData);
      const regions = processRegionStats(reportsData);
      const timeline = processTimelineData(reportsData);

      setReports(reportsData);
      setAnalysts(analystsWithStats);
      setRegionStats(regions);
      setTimelineData(timeline);

    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const processAnalystStats = (analysts: any[], actions: ReportAction[], reports: DengueReport[]): Analyst[] => {
    const actionsByAnalyst = new Map<string, ReportAction[]>();
    actions.forEach(action => {
      if (!actionsByAnalyst.has(action.actorId)) {
        actionsByAnalyst.set(action.actorId, []);
      }
      actionsByAnalyst.get(action.actorId)!.push(action);
    });

    return analysts.map(analyst => {
      const analystActions = actionsByAnalyst.get(analyst.id) || [];
      const resolvedActions = analystActions.filter(a => a.action === 'resolved');
      
      let totalResolutionTimeMs = 0;
      resolvedActions.forEach(action => {
          const report = reports.find(r => r.id === action.reportId);
          if(report) {
              totalResolutionTimeMs += action.createdAt.toMillis() - report.createdAt.toMillis();
          }
      });

      const avgTimeHours = resolvedActions.length > 0 ? (totalResolutionTimeMs / resolvedActions.length) / (1000 * 60 * 60) : 0;

      return {
        id: analyst.id,
        full_name: analyst.full_name,
        total_reports: analystActions.length,
        resolved_reports: resolvedActions.length,
        average_resolution_time_hours: avgTimeHours
      };
    });
  };

  const getRegionFromCoordinates = (lat: number, lng: number) => {
    // This is a simplistic example. A real implementation might use a geocoding API or polygon checks.
    if (lat > -15.7) return "Zona Norte";
    if (lat < -15.9) return "Zona Sul";
    if (lng > -47.9) return "Zona Leste";
    if (lng < -48.1) return "Zona Oeste";
    return "Zona Central";
  };

  const processRegionStats = (reportsData: DengueReport[]): RegionStats[] => {
    const regions = new Map<string, RegionStats>();
    reportsData.forEach(report => {
      const regionName = getRegionFromCoordinates(report.location.latitude, report.location.longitude);
      const current = regions.get(regionName) || { region: regionName, total_reports: 0, resolved: 0, pending: 0, in_progress: 0 };
      current.total_reports++;
      if (report.status === 'resolved') current.resolved++;
      else if (report.status === 'pending') current.pending++;
      else if (report.status === 'in_progress') current.in_progress++;
      regions.set(regionName, current);
    });
    return Array.from(regions.values());
  };

  const processTimelineData = (reportsData: DengueReport[]): any[] => {
      const timeline: { [key: string]: { date: string; total: number; resolved: number } } = {};
      reportsData.forEach(report => {
        const date = report.createdAt.toDate().toISOString().split('T')[0];
        if (!timeline[date]) timeline[date] = { date, total: 0, resolved: 0 };
        timeline[date].total++;
        if (report.status === 'resolved') timeline[date].resolved++;
      });
      return Object.values(timeline).sort((a, b) => a.date.localeCompare(b.date));
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;
  }

  return (
    <div className="space-y-6">
        <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
                {[{ id: 'overview', name: 'Visão Geral', icon: BarChart3 }, { id: 'analysts', name: 'Analistas', icon: Users }, { id: 'regions', name: 'Regiões', icon: MapPin }, { id: 'reports', name: 'Relatórios', icon: FileText }].map(tab => (
                    <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                        <tab.icon className={`-ml-0.5 mr-2 h-5 w-5 ${activeTab === tab.id ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'}`} />
                        {tab.name}
                    </button>
                ))}
            </nav>
        </div>

        {activeTab === 'overview' && (
             <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-lg shadow-sm"><div className="text-sm font-medium text-gray-500">Denúncias</div><div className="text-lg font-semibold">{reports.length}</div></div>
                    <div className="bg-white p-4 rounded-lg shadow-sm"><div className="text-sm font-medium text-gray-500">Resolvidas</div><div className="text-lg font-semibold">{reports.filter(r => r.status === 'resolved').length}</div></div>
                    <div className="bg-white p-4 rounded-lg shadow-sm"><div className="text-sm font-medium text-gray-500">Analistas</div><div className="text-lg font-semibold">{analysts.length}</div></div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Evolução de Denúncias</h3>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={timelineData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis /><Tooltip /><Legend /><Line type="monotone" dataKey="total" name="Total" stroke="#3b82f6" /><Line type="monotone" dataKey="resolved" name="Resolvidas" stroke="#10b981" /></LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        )}

        {activeTab === 'analysts' && (
            <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Desempenho dos Analistas</h3>
                 <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Analista</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Denúncias Atribuídas</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resolvidas</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tempo Médio (horas)</th></tr></thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {analysts.map(analyst => (
                                <tr key={analyst.id}><td className="px-6 py-4 text-sm font-medium">{analyst.full_name}</td><td className="px-6 py-4 text-sm">{analyst.total_reports}</td><td className="px-6 py-4 text-sm">{analyst.resolved_reports}</td><td className="px-6 py-4 text-sm">{analyst.average_resolution_time_hours.toFixed(1)}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        )}
        
        {activeTab === 'regions' && (
            <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Estatísticas por Região</h3>
                <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={regionStats}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="region" /><YAxis /><Tooltip /><Legend /><Bar dataKey="resolved" name="Resolvidas" fill="#10b981" /><Bar dataKey="in_progress" name="Em Análise" fill="#f59e0b" /><Bar dataKey="pending" name="Pendentes" fill="#ef4444" /></BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        )}

        {activeTab === 'reports' && (
            <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Relatórios Gerais</h3>
                <p>Funcionalidade de exportação de relatórios pode ser adicionada aqui.</p>
            </div>
        )}

        {selectedImage && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setSelectedImage(null)}>
              <div className="bg-white p-4 rounded-lg max-w-xl w-full" onClick={e => e.stopPropagation()}>
                <img src={selectedImage} alt="Foto da denúncia" className="max-h-[80vh] w-auto mx-auto" />
                <button onClick={() => setSelectedImage(null)} className="mt-4 w-full py-2 bg-gray-200 rounded-md">Fechar</button>
              </div>
            </div>
        )}
    </div>
  );
}