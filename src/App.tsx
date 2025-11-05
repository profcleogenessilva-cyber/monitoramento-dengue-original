
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminLayout } from './layouts/AdminLayout';
import { Login } from './pages/Login';
import { AdminDashboard } from './pages/AdminDashboard';
import { CitizenReport } from './pages/CitizenReport';
import { HomePage } from './pages/HomePage';

function App() {
  return (
    // Adicionado `basename` para alinhar com a configuração do Vite
    <BrowserRouter basename="/5173">
      <AuthProvider>
        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
        <Routes>
          {/* Rotas Públicas */}
          <Route path="/" element={<HomePage />} />
          <Route path="/denuncia" element={<CitizenReport />} />
          <Route path="/login" element={<Login />} />

          {/* Rotas Protegidas do Painel de Administração */}
          <Route 
            path="/admin"
            element={
              // Adicionado `allowedRoles` necessário pelo componente
              <ProtectedRoute allowedRoles={['admin', 'supervisor', 'analyst']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} /> 
            <Route path="dashboard" element={<AdminDashboard />} />
          </Route>

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
