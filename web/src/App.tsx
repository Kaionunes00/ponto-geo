import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { Layout } from './componentes/Layout';
import { Carregando } from './componentes/ui';
import { Login } from './paginas/Login';
import { Registros } from './paginas/Registros';
import { FuncionarioDetalhe } from './paginas/FuncionarioDetalhe';
import { Jornadas } from './paginas/Jornadas';
import { Funcionarios } from './paginas/Funcionarios';
import { Locais } from './paginas/Locais';
import { Empresa } from './paginas/Empresa';

function Protegido() {
  const { usuario, verificando } = useAuth();
  if (verificando) return <Carregando texto="Verificando sessão..." />;
  if (!usuario) return <Navigate to="/login" replace />;
  return <Layout />;
}

function Rotas() {
  const { usuario, verificando } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={!verificando && usuario ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Protegido />}>
        <Route index element={<Registros />} />
        <Route path="jornadas" element={<Jornadas />} />
        <Route path="funcionarios" element={<Funcionarios />} />
        <Route path="funcionarios/:id" element={<FuncionarioDetalhe />} />
        <Route path="locais" element={<Locais />} />
        <Route path="empresa" element={<Empresa />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Rotas />
      </BrowserRouter>
    </AuthProvider>
  );
}
