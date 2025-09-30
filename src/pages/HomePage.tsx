import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl md:text-6xl">
            Denúncia de Focos de Dengue
          </h1>
          <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
            Ajude a combater a dengue em sua cidade. Faça sua denúncia de forma rápida e segura.
          </p>
        </div>

        <div className="mt-16">
          <div className="max-w-lg mx-auto">
            {/* Card de Denúncia */}
            <div className="relative group">
              <div className="relative bg-white rounded-lg shadow-lg transition-all duration-300 hover:shadow-xl p-8">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-red-500 text-white mx-auto">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-medium text-gray-900 text-center">Denunciar Foco de Dengue</h3>
                  <p className="mt-2 text-base text-gray-500 text-center">
                    Encontrou um possível foco do mosquito? Faça sua denúncia e ajude sua comunidade.
                  </p>
                  <div className="mt-6">
                    <Link
                      to="/denuncia"
                      className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                    >
                      Fazer Denúncia
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tutorial de Denúncia */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Como Fazer uma Denúncia</h2>
          
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow p-6">
              <ol className="list-decimal list-inside space-y-3 text-gray-600">
                <li>Clique no botão "Fazer Denúncia"</li>
                <li>Preencha seus dados pessoais (CPF, telefone e nome)</li>
                <li>Permita o acesso à sua localização quando solicitado</li>
                <li>Tire uma foto do possível foco de dengue</li>
                <li>Complete o reCAPTCHA para verificação</li>
                <li>Aceite os termos de uso</li>
                <li>Envie sua denúncia</li>
              </ol>

              <div className="mt-6 p-4 bg-blue-50 rounded-md">
                <p className="text-sm text-blue-700">
                  <strong>Importante:</strong> Suas informações pessoais são protegidas e serão usadas apenas para o acompanhamento da denúncia.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}