import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ErroApi } from '../api/cliente';
import { useAuth } from '../auth/AuthContext';
import { Marca } from '../componentes/Layout';
import { Alerta, Botao, Campo } from '../componentes/ui';

/** UC01 — Login do Gestor/RH (canal web). */
export function Login() {
  const { entrar, aviso } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
      navigate('/', { replace: true });
    } catch (err) {
      setErro(err instanceof ErroApi ? err.message : 'Não foi possível entrar.');
    } finally {
      setEnviando(false);
    }
  }

  const mensagem = erro ?? aviso;

  return (
    <div className="grid min-h-full md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-gradient-to-br from-primaria to-primaria-escura p-12 text-white md:flex">
        <Marca claro />
        <div>
          <h2 className="font-titulo text-4xl leading-tight font-bold">
            O ponto da equipe,
            <br />
            validado pelo local.
          </h2>
          <p className="mt-4 max-w-md text-white/80">
            Acompanhe as batidas, as jornadas e os locais autorizados. Cada registro guarda onde e quando foi feito, e o
            horário é sempre o do servidor.
          </p>
        </div>
        <p className="text-sm text-white/60">UFC Sobral · Engenharia de Software · 2026.2</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <form onSubmit={enviar} className="w-full max-w-sm" noValidate>
          <div className="mb-8 md:hidden">
            <Marca />
          </div>
          <span className="inline-flex rounded-full bg-primaria/10 px-3 py-1 text-xs font-semibold text-primaria">
            Gestor / RH
          </span>
          <h1 className="mt-3 font-titulo text-3xl font-bold tracking-tight">Entrar</h1>
          <p className="mt-1 mb-8 text-sm text-texto-suave">Acesse o painel da sua empresa.</p>

          <div className="space-y-4">
            <Campo
              rotulo="E-mail"
              type="email"
              autoComplete="username"
              placeholder="voce@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Campo
              rotulo="Senha"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </div>

          {mensagem && (
            <div className="mt-4">
              <Alerta>{mensagem}</Alerta>
            </div>
          )}

          <Botao type="submit" carregando={enviando} className="mt-6 h-12 w-full text-base">
            Entrar
          </Botao>
          <p className="mt-6 text-center text-xs text-texto-suave">
            Funcionários registram o ponto pelo aplicativo no celular.
          </p>
        </form>
      </section>
    </div>
  );
}
