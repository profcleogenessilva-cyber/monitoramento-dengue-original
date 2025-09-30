import React, { useState, useEffect, useRef } from 'react';
import { Camera, MapPin } from 'lucide-react';
import Compressor from 'compressorjs';
import { supabase } from '../lib/supabase';
import { toast } from 'react-toastify';
import ReCAPTCHA from 'react-google-recaptcha';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

type Location = {
  latitude: number;
  longitude: number;
  accuracy?: number;
};

// Componente para o marcador no mapa
function LocationMarker({ location, setLocation }: { 
  location: Location | null;
  setLocation: (location: Location) => void;
}) {
  useMapEvents({
    click(e) {
      setLocation({
        latitude: e.latlng.lat,
        longitude: e.latlng.lng
      });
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
          
          // Show map automatically if accuracy is greater than 50 meters
          if (position.coords.accuracy > 50) {
            setShowMap(true);
            toast.info('A precisão da localização está baixa. Por favor, ajuste manualmente no mapa.');
          }
        },
        (error) => {
          console.error('Erro ao obter localização:', error);
          toast.error('Não foi possível obter sua localização');
          setShowMap(true); // Show map for manual selection
        }
      );
    } else {
      toast.error('Seu navegador não suporta geolocalização');
      setShowMap(true); // Show map for manual selection
    }
  }, []);

  const validateCPF = (cpf: string) => {
    cpf = cpf.replace(/[^\d]/g, '');
    if (cpf.length !== 11) return false;
    
    let sum = 0;
    let remainder;
    
    if (cpf === '00000000000') return false;
    
    for (let i = 1; i <= 9; i++) {
      sum = sum + parseInt(cpf.substring(i - 1, i)) * (11 - i);
    }
    
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.substring(9, 10))) return false;
    
    sum = 0;
    for (let i = 1; i <= 10; i++) {
      sum = sum + parseInt(cpf.substring(i - 1, i)) * (12 - i);
    }
    
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.substring(10, 11))) return false;
    
    return true;
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      new Compressor(file, {
        quality: 0.6,
        maxWidth: 1024,
        success: (compressedFile) => {
          setPhoto(compressedFile);
          const reader = new FileReader();
          reader.onloadend = () => {
            setPhotoPreview(reader.result as string);
          };
          reader.readAsDataURL(compressedFile);
        },
        error: (err) => {
          console.error(err);
          toast.error('Erro ao comprimir a imagem');
        },
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateCPF(cpf)) {
      toast.error('CPF inválido');
      return;
    }
    
    if (!termsAccepted) {
      toast.error('Você precisa aceitar os termos de uso');
      return;
    }

    if (!location) {
      toast.error('Aguarde a obtenção da sua localização ou selecione manualmente no mapa');
      return;
    }

    if (!photo) {
      toast.error('Por favor, tire uma foto do foco de dengue');
      return;
    }

    if (!recaptchaValue) {
      toast.error('Por favor, complete a verificação do reCAPTCHA');
      return;
    }
    
    setLoading(true);
    
    try {
      // Test Supabase connection first
      const { error: connectionError } = await supabase
        .from('users')
        .select('count')
        .limit(1);

      if (connectionError) {
        throw new Error(`Erro de conexão com o servidor: ${connectionError.message}`);
      }

      // First check if the user exists
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('cpf', cpf)
        .single();

      let userId;

      if (existingUser) {
        // If user exists, use their ID
        userId = existingUser.id;
      } else {
        // If user doesn't exist, create new user
        const { data: newUser, error: userError } = await supabase
          .from('users')
          .insert([
            {
              role: 'citizen',
              full_name: fullName,
              phone,
              cpf
            }
          ])
          .select()
          .single();

        if (userError) {
          throw userError;
        }

        userId = newUser.id;
      }

      // Upload photo
      const fileExt = photo.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('dengue-photos')
        .upload(filePath, photo);

      if (uploadError) throw uploadError;

      // Create report
      const { error: reportError } = await supabase
        .from('dengue_reports')
        .insert([
          {
            user_id: userId,
            photo_url: uploadData.path,
            latitude: location.latitude,
            longitude: location.longitude,
            status: 'pending'
          }
        ]);

      if (reportError) {
        // If report creation fails, remove the uploaded photo
        await supabase.storage.from('dengue-photos').remove([filePath]);
        throw reportError;
      }

      toast.success('Denúncia registrada com sucesso!');
      
      // Reset form
      setCpf('');
      setPhone('');
      setFullName('');
      setPhoto(null);
      setPhotoPreview(null);
      setTermsAccepted(false);
      setRecaptchaValue(null);
      recaptchaRef.current?.reset();
    } catch (error: any) {
      console.error('Erro completo:', error);
      
      if (error.message && error.message.includes('Failed to fetch')) {
        toast.error('Erro de conexão. Verifique sua internet e tente novamente.');
      } else if (error.message && error.message.includes('Erro de conexão com o servidor')) {
        toast.error('Não foi possível conectar ao servidor. Tente novamente em alguns minutos.');
      } else if (error.code === '23505') {
        toast.error('Este CPF já está cadastrado no sistema. Você pode continuar com a denúncia.');
      } else {
        toast.error(`Erro ao registrar denúncia: ${error.message || 'Tente novamente.'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">
            Registrar Foco de Dengue
          </h2>
          <div className="mt-2 text-sm text-gray-600">
            Ajude a combater a dengue em sua cidade
          </div>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div className="mb-4">
              <label htmlFor="cpf" className="block text-sm font-medium text-gray-700">
                CPF
              </label>
              <input
                type="text"
                id="cpf"
                required
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                placeholder="000.000.000-00"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
            </div>

            <div className="mb-4">
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Telefone
              </label>
              <div className="mt-1 flex rounded-md shadow-sm">
                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                  +55
                </span>
                <input
                  type="tel"
                  id="phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="flex-1 block w-full rounded-none rounded-r-md border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                Nome Completo
              </label>
              <input
                type="text"
                id="fullName"
                required
                value={fullName}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                  setFullName(value);
                }}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700">
                Foto do Foco
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                <div className="space-y-1 text-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="mx-auto h-32 w-32 object-cover rounded-lg"
                    />
                  ) : (
                    <Camera className="mx-auto h-12 w-12 text-gray-400" />
                  )}
                  <div className="flex text-sm text-gray-600">
                    <label htmlFor="photo" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                      <span>Carregar foto</span>
                      <input
                        id="photo"
                        name="photo"
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        onChange={handlePhotoChange}
                        required
                      />
                    </label>
                  </div>
                  <div className="text-xs text-gray-500">PNG, JPG até 10MB</div>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Localização
                </label>
                <button
                  type="button"
                  onClick={() => setShowMap(!showMap)}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  {showMap ? 'Ocultar Mapa' : 'Ajustar no Mapa'}
                </button>
              </div>

              {location && (
                <div className="mb-4 p-3 bg-white rounded-md">
                  <div className="text-sm text-gray-700">
                    <span className="font-medium">Localização atual:</span>
                    <br />
                    Latitude: {location.latitude.toFixed(6)}
                    <br />
                    Longitude: {location.longitude.toFixed(6)}
                    {location.accuracy && (
                      <div className="mt-1">
                        <span className="font-medium">Precisão:</span> {location.accuracy.toFixed(0)} metros
                        {location.accuracy > 50 && (
                          <div className="text-red-600 text-sm mt-1">
                            ⚠️ Precisão baixa. Por favor, ajuste a localização no mapa.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {showMap && (
                <div className="h-[400px] rounded-lg overflow-hidden border-2 border-blue-300">
                  <MapContainer
                    center={location ? [location.latitude, location.longitude] : [-15.7801, -47.9292]}
                    zoom={15}
                    style={{ height: "100%" }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <LocationMarker location={location} setLocation={setLocation} />
                  </MapContainer>
                </div>
              )}

              {showMap && (
                <div className="mt-2 text-sm text-blue-600 text-center">
                  Clique no mapa para ajustar a localização exata do foco
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center">
            <input
              id="terms"
              name="terms"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
            <label htmlFor="terms" className="ml-2 block text-sm text-gray-900">
              Li e aceito os termos de uso e política de privacidade
            </label>
          </div>

          <div className="flex justify-center">
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey="6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"
              onChange={(value) => setRecaptchaValue(value)}
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Registrando...' : 'Registrar Foco'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}