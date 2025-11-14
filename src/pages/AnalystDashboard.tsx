import React from 'react';
import { auth } from '../firebase/config';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

export function AnalystDashboard() {

  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Você foi desconectado com sucesso.');
      navigate('/login');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
      toast.error('Não foi possível fazer o logout. Tente novamente.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-md">
        <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">Painel do Analista</h1>
          <button 
            onClick={handleLogout}
            className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
          >
            Sair
          </button>
        </nav>
      </header>
      
      <main className="container mx-auto px-6 py-8">
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">Denúncias Pendentes</h2>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <p className="text-gray-600">Aqui será exibida a lista de denúncias para análise.</p>
          {/* A lógica para buscar e exibir as denúncias será implementada aqui. */}
        </div>
      </main>
    </div>
  );
}