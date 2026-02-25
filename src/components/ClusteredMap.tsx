import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Icon, LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Timestamp } from 'firebase/firestore';
import { useEffect } from 'react';

// --- Tipos ---
type DengueReport = {
  id: string;
  photo_url: string;
  location: { latitude: number; longitude: number; };
  status: string;
  createdAt: Timestamp;
  user: { full_name: string; phone: string; } | null;
};

type ClusteredMapProps = {
  reports: DengueReport[];
  onImageClick: (photoUrl: string) => void;
  onStatusChange: (reportId: string, newStatus: 'pending' | 'in_progress' | 'resolved') => void;
  mapCenter: LatLngExpression;
  setMapCenter: (center: LatLngExpression) => void;
  mapZoom: number;
  setMapZoom: (zoom: number) => void;
};

// --- Componente do Marcador ---
function MapMarker({ report, onImageClick, onStatusChange }: { report: DengueReport; onImageClick: (url: string) => void; onStatusChange: (id: string, status: any) => void; }) {
  const map = useMap();

  const handleImageClick = (url: string) => {
    onImageClick(url);
    map.closePopup();
  };

  return (
    <Marker position={[report.location.latitude, report.location.longitude]} icon={getStatusIcon(report.status)}>
      <Popup>
        <div className="p-2 w-60">
          <p className="font-semibold">Denúncia #{report.id.slice(0, 8)}</p>
          <p className="text-sm text-gray-600">Denunciante: {report.user?.full_name || 'Anônimo'}</p>
          <p>Status: {report.status === 'pending' ? 'Pendente' : report.status === 'in_progress' ? 'Em Análise' : 'Resolvido'}</p>
          <p>Data: {report.createdAt.toDate().toLocaleString()}</p>
          <button onClick={() => handleImageClick(report.photo_url)} className="mt-2 text-blue-600 hover:text-blue-800">Ver Foto</button>
          <div className="mt-3 pt-2 border-t">
            <p className="text-xs font-semibold mb-1">Mudar Status:</p>
            <div className="flex justify-around">
              <button onClick={() => onStatusChange(report.id, 'pending')} className="px-2 py-1 text-xs rounded-md bg-red-100 text-red-700 hover:bg-red-200">Pendente</button>
              <button onClick={() => onStatusChange(report.id, 'in_progress')} className="px-2 py-1 text-xs rounded-md bg-yellow-100 text-yellow-700 hover:bg-yellow-200">Em Análise</button>
              <button onClick={() => onStatusChange(report.id, 'resolved')} className="px-2 py-1 text-xs rounded-md bg-green-100 text-green-700 hover:bg-green-200">Resolvido</button>
            </div>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

// --- Ícones ---
const getStatusIcon = (status: string) => {
  const iconUrl = status === 'pending' ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png' :
                  status === 'in_progress' ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png' :
                  'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png';
  return new Icon({
    iconUrl,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
  });
};

// --- Atualizador de Mapa ---
function MapViewUpdater({ setMapCenter, setMapZoom }: { setMapCenter: (center: LatLngExpression) => void; setMapZoom: (zoom: number) => void; }) {
  const map = useMap();
  useEffect(() => {
    const onMoveEnd = () => {
      const center = map.getCenter();
      setMapCenter([center.lat, center.lng]);
      setMapZoom(map.getZoom());
    };
    map.on('moveend', onMoveEnd);
    return () => { map.off('moveend', onMoveEnd); };
  }, [map, setMapCenter, setMapZoom]);
  return null;
}

// --- Componente Principal do Mapa ---
export function ClusteredMap({ reports, onImageClick, onStatusChange, mapCenter, setMapCenter, mapZoom, setMapZoom }: ClusteredMapProps) {
  
  const mapKey = reports.map(r => r.status).join('-');

  return (
    <MapContainer key={mapKey} center={mapCenter} zoom={mapZoom} style={{ height: "100%", width: "100%" }}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
      <MapViewUpdater setMapCenter={setMapCenter} setMapZoom={setMapZoom} />
      {reports.map((report) => (
        <MapMarker
            key={report.id}
            report={report}
            onImageClick={onImageClick}
            onStatusChange={onStatusChange}
        />
      ))}
    </MapContainer>
  );
}
