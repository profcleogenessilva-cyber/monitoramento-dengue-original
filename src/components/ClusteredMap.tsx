import { MapContainer, TileLayer } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { Marker, Popup } from 'react-leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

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

type ClusteredMapProps = {
  reports: DengueReport[];
  onImageClick: (photoUrl: string) => void;
};

const getStatusIcon = (status: string) => {
  const iconUrl = status === 'pending'
    ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png'
    : status === 'in_progress'
      ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png'
      : 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png';

  return new Icon({
    iconUrl,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

export function ClusteredMap({ reports, onImageClick }: ClusteredMapProps) {
  const center = reports.length > 0
    ? [
        reports.reduce((sum, report) => sum + report.latitude, 0) / reports.length,
        reports.reduce((sum, report) => sum + report.longitude, 0) / reports.length
      ] as [number, number]
    : [-15.9437, -48.2596] as [number, number];

  const getPhotoUrl = (url: string) => {
    if (url.startsWith('http')) return url;
    return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/dengue-photos/${url}`;
  };

  return (
    <MapContainer
      center={center}
      zoom={13}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <MarkerClusterGroup
        chunkedLoading
        maxClusterRadius={40}
        spiderfyOnMaxZoom={true}
        showCoverageOnHover={true}
        zoomToBoundsOnClick={true}
      >
        {reports.map((report) => (
          <Marker
            key={report.id}
            position={[report.latitude, report.longitude]}
            icon={getStatusIcon(report.status)}
          >
            <Popup>
              <div className="p-2">
                <p className="font-semibold">Denúncia #{report.id.slice(0, 8)}</p>
                <p className="text-sm text-gray-600">
                  Denunciante: {report.user?.full_name || 'Anônimo'}
                </p>
                <p>Status: {
                  report.status === 'pending' ? 'Pendente' :
                  report.status === 'in_progress' ? 'Em Análise' : 'Resolvido'
                }</p>
                <p>Data: {new Date(report.created_at).toLocaleString()}</p>
                <button
                  onClick={() => onImageClick(getPhotoUrl(report.photo_url))}
                  className="mt-2 text-blue-600 hover:text-blue-800"
                >
                  Ver Foto
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MarkerClusterGroup>
    </MapContainer>
  );
}