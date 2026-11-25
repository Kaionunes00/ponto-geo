import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, quandoSessaoExpirar, sessao } from '../api/cliente';
import type { Usuario } from '../api/tipos';

interface Auth {
  usuario: Usuario | null;
  verificando: boolean;
  aviso: string | null;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [verificando, setVerificando] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);

  // Qualquer 401 da API derruba a sessão e volta ao login com o motivo.
  useEffect(() => {
    quandoSessaoExpirar((mensagem) => {
      setUsuario(null);
      setAviso(mensagem);
    });
  }, []);

  // Ao recarregar a página, recupera a sessão da aba.
  useEffect(() => {
    if (!sessao.token()) {
      setVerificando(false);
      return;
    }
    api
      .get<Usuario>('/auth/me')
      .then(setUsuario)
      .catch(() => sessao.limpar())
      .finally(() => setVerificando(false));
  }, []);

  const entrar = useCallback(async (email: string, senha: string) => {
    // canal "web": um Funcionário recebe 403 PERFIL_CANAL_INCOMPATIVEL.
    const r = await api.post<{ token: string; usuario: Usuario }>('/auth/login', { email, senha, canal: 'web' });
    sessao.salvar(r.token);
    setAviso(null);
    setUsuario(r.usuario);
  }, []);

  const sair = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // sessão sem estado: sair funciona mesmo sem resposta do servidor
    }
    sessao.limpar();
    setUsuario(null);
  }, []);

  return (
    <AuthContext.Provider value={{ usuario, verificando, aviso, entrar, sair }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}
