import React, { useState, useEffect, useRef } from 'react';
import { Camera } from 'lucide-react';
import Compressor from 'compressorjs';
import { toast } from 'react-toastify';
import ReCAPTCHA from 'react-google-recaptcha';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Firebase imports
import { storage } from '../firebase/config';
// import { httpsCallable } from 'firebase/functions';
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from 'firebase/storage';

// A função é preparada aqui, uma vez por renderização do componente
// const submitReportFunction = httpsCallable(functions, 'submitcitizenreport');

type Location = {
  latitude: number;
  longitude: number;
  accuracy?: number;
};

function LocationMarker({ location, setLocation }: { 
  location: Location | null;
  setLocation: (location: Location) => void;
}) {
  useMapEvents({
    click(e) {
      setLocation({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    },
  });

  if (!location) return null;

  return (
    <Marker
      position={[location.latitude, location.longitude]}
      icon={new Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      })}
    />
  );
}

export function CitizenReport() {
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<Location | null>(null);
  const [recaptchaValue, setRecaptchaValue] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          };
          setLocation(newLocation);
          if (position.coords.accuracy > 50) {
            setShowMap(true);
            toast.info('A precisão da sua localização é baixa. Ajuste no mapa, por favor.');
          }
        },
        () => {
          toast.error('Não foi possível obter sua localização. Por favor, selecione manualmente no mapa.');
          setShowMap(true);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      toast.error('Geolocalização não é suportada por este navegador. Por favor, selecione manualmente no mapa.');
      setShowMap(true);
    }
  }, []);

  const validateCPF = (cpf: string) => {
    cpf = cpf.replace(/[^\d]/g, '');
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let sum = 0;
    for (let i = 1; i <= 9; i++) sum += parseInt(cpf.substring(i - 1, i)) * (11 - i);
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.substring(9, 10))) return false;
    sum = 0;
    for (let i = 1; i <= 10; i++) sum += parseInt(cpf.substring(i - 1, i)) * (12 - i);
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.substring(10, 11))) return false;
    return true;
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      new Compressor(file, {
        quality: 0.6,
        maxWidth: 1024,
        success: (compressedFile) => {
          setPhoto(compressedFile as File);
          const reader = new FileReader();
          reader.onloadend = () => setPhotoPreview(reader.result as string);
          reader.readAsDataURL(compressedFile);
        },
        error: (err) => {
          toast.error('Erro ao comprimir imagem: ' + err.message);
        },
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateCPF(cpf)) return toast.error('CPF inválido');
    if (!termsAccepted) return toast.error('Você deve aceitar os termos de uso');
    if (!location) return toast.error('Localização é obrigatória');
    if (!photo) return toast.error('A foto do foco é obrigatória');
    if (!recaptchaValue) return toast.error('Complete a verificação reCAPTCHA');

    setLoading(true);
    let photoStorageRef: any = null; // Para o rollback

    try {
      // --- Etapa 1: Upload da Foto ---
      const fileExt = photo.name.split('.').pop();
      const fileName = `report-${Date.now()}.${fileExt}`;
      const photoPath = `dengue-photos/${fileName}`;
      photoStorageRef = storageRef(storage, photoPath);
      await uploadBytes(photoStorageRef, photo);

      // --- Etapa 2: Obter a URL pública ---
      await getDownloadURL(photoStorageRef);

      // --- Etapa 3: Chamar a Cloud Function (Desativado Temporariamente) ---
      toast.info("A funcionalidade de envio de denúncia está em manutenção. Tente novamente mais tarde.");
      // await submitReportFunction({
      //   cpf: cpf.replace(/[^\d]/g, ''),
      //   full_name: fullName,
      //   phone_number: phone,
      //   latitude: location.latitude,
      //   longitude: location.longitude,
      //   photo_url: photoUrl,
      // });
      
      // toast.success('Denúncia registrada com sucesso!');

      // --- Etapa 4: Limpar o formulário ---
      setCpf('');
      setPhone('');
      setFullName('');
      setPhoto(null);
      setPhotoPreview(null);
      setTermsAccepted(false);
      setRecaptchaValue(null);
      recaptchaRef.current?.reset();

    } catch (error: any) {
      console.error('Erro ao registrar denúncia:', error);
      toast.error(`Erro ao registrar denúncia: ${error.message}`);
      
      // Rollback: Apagar a foto se a chamada da função falhou
      if (photoStorageRef) {
        try {
          await deleteObject(photoStorageRef);
          toast.info('A foto enviada foi descartada.');
        } catch (rollbackError) {
          console.error('Falha ao excluir a foto durante o rollback:', rollbackError);
        }
      }
    } finally {
      setLoading(false);
    }
  };


  if (!recaptchaSiteKey) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-red-500 text-center p-4 bg-red-100 rounded-md">
          <p>A chave do site reCAPTCHA não foi configurada.</p>
          <p>Por favor, adicione VITE_RECAPTCHA_SITE_KEY ao seu arquivo .env.local.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">Registrar Foco de Dengue</h2>
          <p className="mt-2 text-sm text-gray-600">Ajude a combater a dengue em sua cidade</p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">Nome Completo</label>
              <input type="text" id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"/>
            </div>

            <div className="mb-4">
              <label htmlFor="cpf" className="block text-sm font-medium text-gray-700">CPF</label>
              <input type="text" id="cpf" required value={cpf} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
            </div>

            <div className="mb-4">
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Telefone</label>
              <input type="tel" id="phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(00) 00000-0000" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700">Foto do Foco</label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                <div className="space-y-1 text-center">
                  {photoPreview ? <img src={photoPreview} alt="Preview" className="mx-auto h-32 w-32 object-cover rounded-lg"/> : <Camera className="mx-auto h-12 w-12 text-gray-400" />}
                  <div className="flex text-sm text-gray-600">
                    <label htmlFor="photo" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                      <span>Carregar foto</span>
                      <input id="photo" name="photo" type="file" accept="image/*" capture="environment" className="sr-only" onChange={handlePhotoChange} required />
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">PNG, JPG até 10MB</p>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">Localização</label>
                <button type="button" onClick={() => setShowMap(!showMap)} className="text-sm text-blue-600 hover:text-blue-800">{showMap ? 'Ocultar Mapa' : 'Ajustar no Mapa'}</button>
              </div>
              {location && <div className="text-xs text-gray-600">Lat: {location.latitude.toFixed(5)}, Lon: {location.longitude.toFixed(5)} (Precisão: {location.accuracy?.toFixed(0)}m)</div>}
              {showMap && (
                <div className="h-64 mt-2 rounded-lg overflow-hidden border-2 border-indigo-500">
                  <MapContainer center={location ? [location.latitude, location.longitude] : [-15.78, -47.92]} zoom={15} style={{ height: "100%" }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© OpenStreetMap contributors' />
                    <LocationMarker location={location} setLocation={setLocation} />
                  </MapContainer>
                </div>
              )}
            </div>

            <div className="flex items-center">
              <input id="terms" name="terms" type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded" />
              <label htmlFor="terms" className="ml-2 block text-sm text-gray-900">Li e aceito os termos de uso e política de privacidade</label>
            </div>

            <div className="flex justify-center">
              <ReCAPTCHA ref={recaptchaRef} sitekey={recaptchaSiteKey} onChange={(value) => setRecaptchaValue(value)} />
            </div>

            <div>
              <button type="submit" disabled={loading} className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50">
                {loading ? 'Enviando...' : 'Enviar Denúncia'}
              </button>
            </div>
        </form>
      </div>
    </div>
  );
}
