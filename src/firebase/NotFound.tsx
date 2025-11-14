
import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 text-center">
      <h1 className="text-6xl font-bold text-blue-600">404</h1>
      <h2 className="text-2xl font-semibold mt-4 mb-2">Página Não Encontrada</h2>
      <p className="text-gray-600 mb-6">A página que você está procurando não existe ou foi movida.</p>
      <Link to="/" className="px-6 py-2 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700">
        Voltar para a Página Inicial
      </Link>
    </div>
  );
}
