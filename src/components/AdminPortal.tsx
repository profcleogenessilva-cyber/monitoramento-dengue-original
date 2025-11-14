import { Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';

export function AdminPortal() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-blue-100">
            <Shield className="h-8 w-8 text-blue-600" />
          </div>
          
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Portal Administrativo
          </h2>
          
          <p className="mt-2 text-center text-sm text-gray-600">
            Área restrita para funcionários autorizados do sistema de monitoramento de dengue
          </p>

          <div className="mt-8 space-y-4">
            <Link
              to="/admin-portal/login"
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Entrar no Sistema
            </Link>

            <Link
              to="/"
              className="w-full flex items-center justify-center py-3 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para Página Inicial
            </Link>
          </div>

          <div className="mt-8 border-t border-gray-200 pt-6">
            <h3 className="text-sm font-medium text-gray-900">Acesso Restrito Para:</h3>
            <ul className="mt-4 space-y-2 text-sm text-gray-600">
              <li className="flex items-center">
                • Analistas de Campo
              </li>
              <li className="flex items-center">
                • Supervisores de Equipe
              </li>
              <li className="flex items-center">
                • Administradores do Sistema
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}