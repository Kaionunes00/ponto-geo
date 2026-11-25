import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Botao } from './ui';

const ITENS = [
  { para: '/', rotulo: 'Registros', icone: 'M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  { para: '/jornadas', rotulo: 'Jornadas', icone: 'M4 19V9m6 10V5m6 14v-7m4 7H2' },
  { para: '/funcionarios', rotulo: 'Funcionários', icone: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 19v-1a4 4 0 0 0-3-3.87M16 3.13a3.5 3.5 0 0 1 0 6.75' },
  { para: '/locais', rotulo: 'Locais autorizados', icone: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z' },
  { para: '/empresa', rotulo: 'Empresa', icone: 'M3 21h18M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16m0-10h2a2 2 0 0 1 2 2v8M9 7h2M9 11h2M9 15h2' },
];

export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="h-9 w-9" />
      <div className="leading-tight">
        <div className={`font-titulo text-lg font-bold ${claro ? 'text-white' : ''}`}>PontoFlex</div>
        <div className={`text-[11px] font-medium ${claro ? 'text-white/70' : 'text-texto-suave'}`}>Gestor / RH</div>
      </div>
    </div>
  );
}

export function Layout() {
  const { usuario, sair } = useAuth();

  return (
    <div className="flex min-h-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-borda bg-cartao px-4 py-6 md:flex">
        <div className="px-2">
          <Marca />
        </div>
        <nav className="mt-8 flex flex-col gap-1" aria-label="Menu principal">
          {ITENS.map((i) => (
            <NavLink
              key={i.para}
              to={i.para}
              end={i.para === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 font-titulo text-sm font-semibold transition-colors ${
                  isActive ? 'bg-secundaria text-primaria' : 'text-texto-suave hover:bg-fundo hover:text-texto'
                }`
              }
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={i.icone} />
              </svg>
              {i.rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-xl bg-fundo p-3">
          <div className="truncate font-titulo text-sm font-semibold">{usuario?.nome}</div>
          <div className="truncate text-xs text-texto-suave">{usuario?.empresa}</div>
          <Botao variante="fantasma" className="mt-2 h-8 w-full justify-start px-2" onClick={sair}>
            Sair
          </Botao>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Menu compacto para telas estreitas */}
        <header className="flex items-center justify-between gap-3 border-b border-borda bg-cartao px-4 py-3 md:hidden">
          <Marca />
          <Botao variante="fantasma" onClick={sair}>
            Sair
          </Botao>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-borda bg-cartao px-3 py-2 md:hidden" aria-label="Menu">
          {ITENS.map((i) => (
            <NavLink
              key={i.para}
              to={i.para}
              end={i.para === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${isActive ? 'bg-secundaria text-primaria' : 'text-texto-suave'}`
              }
            >
              {i.rotulo}
            </NavLink>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
