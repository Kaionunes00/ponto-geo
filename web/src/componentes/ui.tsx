/**
 * Componentes de interface com os tokens do Figma (cores, raios, Outfit/Inter).
 */
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ─── Botões ──────────────────────────────────────────────────────────────
type Variante = 'primario' | 'secundario' | 'perigo' | 'fantasma';
const VARIANTES: Record<Variante, string> = {
  primario: 'bg-primaria text-white hover:bg-primaria-escura shadow-sm shadow-primaria/20',
  secundario: 'bg-cartao text-texto border border-borda hover:bg-fundo',
  perigo: 'bg-cartao text-perigo-escuro border border-perigo/30 hover:bg-perigo/5',
  fantasma: 'text-texto-suave hover:bg-suave hover:text-texto',
};

export function Botao({
  variante = 'primario',
  carregando = false,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; carregando?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || carregando}
      className={cx(
        'inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 font-titulo text-sm font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTES[variante],
        className,
      )}
    >
      {carregando && <Girando className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Girando({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={cx('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// ─── Campos ──────────────────────────────────────────────────────────────
const CLASSE_CAMPO =
  'h-10 w-full rounded-xl border-[1.5px] border-borda bg-cartao px-3 text-sm text-texto outline-none transition-colors placeholder:text-texto-suave/70 focus:border-primaria disabled:bg-fundo';

export function Campo({
  rotulo,
  erro,
  ajuda,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; erro?: string; ajuda?: ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-titulo text-[13px] font-semibold">
        {rotulo}
      </label>
      <input
        id={id}
        {...props}
        aria-invalid={!!erro}
        className={cx(CLASSE_CAMPO, erro && 'border-perigo focus:border-perigo')}
      />
      {erro ? (
        <p className="mt-1 text-xs text-perigo-escuro">{erro}</p>
      ) : (
        ajuda && <p className="mt-1 text-xs text-texto-suave">{ajuda}</p>
      )}
    </div>
  );
}

export function Selecao({
  rotulo,
  erro,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { rotulo: string; erro?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-titulo text-[13px] font-semibold">
        {rotulo}
      </label>
      <select id={id} {...props} className={cx(CLASSE_CAMPO, 'pr-8', erro && 'border-perigo')}>
        {children}
      </select>
      {erro && <p className="mt-1 text-xs text-perigo-escuro">{erro}</p>}
    </div>
  );
}

// ─── Estrutura ───────────────────────────────────────────────────────────
export function Cartao({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-cartao border border-borda bg-cartao', className)}>{children}</div>;
}

export function CabecalhoPagina({ titulo, descricao, acoes }: { titulo: string; descricao?: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-titulo text-2xl font-bold tracking-tight">{titulo}</h1>
        {descricao && <p className="mt-1 text-sm text-texto-suave">{descricao}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}

type Tom = 'sucesso' | 'perigo' | 'alerta' | 'primaria' | 'neutro';
const TONS: Record<Tom, string> = {
  sucesso: 'bg-sucesso/12 text-sucesso-escuro',
  perigo: 'bg-perigo/10 text-perigo-escuro',
  alerta: 'bg-alerta/15 text-alerta-escuro',
  primaria: 'bg-primaria/10 text-primaria-escura',
  neutro: 'bg-suave text-texto-suave',
};

export function Etiqueta({ tom = 'neutro', children }: { tom?: Tom; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', TONS[tom])}>
      {children}
    </span>
  );
}

// ─── Estados: carregando, vazio, erro ────────────────────────────────────
export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-texto-suave" role="status">
      <Girando /> {texto}
    </div>
  );
}

export function Vazio({ texto = 'Nenhum registro no período.', acao }: { texto?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-texto-suave">
      <svg viewBox="0 0 24 24" className="h-10 w-10 text-borda" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M3 9h18M8 14h8" strokeLinecap="round" />
      </svg>
      {texto}
      {acao}
    </div>
  );
}

export function ErroCarregar({ mensagem, tentarDeNovo }: { mensagem: string; tentarDeNovo?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center text-sm" role="alert">
      <p className="text-perigo-escuro">{mensagem}</p>
      {tentarDeNovo && (
        <Botao variante="secundario" onClick={tentarDeNovo}>
          Tentar de novo
        </Botao>
      )}
    </div>
  );
}

export function Alerta({ tom = 'perigo', children }: { tom?: 'perigo' | 'sucesso' | 'alerta'; children: ReactNode }) {
  return (
    <div role="alert" className={cx('rounded-xl px-4 py-3 text-sm', TONS[tom], tom === 'perigo' && 'border border-perigo/20')}>
      {children}
    </div>
  );
}

// ─── Tabela ──────────────────────────────────────────────────────────────
export function Tabela({ cabecalho, children }: { cabecalho: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-borda text-xs uppercase tracking-wide text-texto-suave">
            {cabecalho.map((c, i) => (
              <th key={i} className="px-4 py-3 font-semibold whitespace-nowrap">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">{children}</tbody>
      </table>
    </div>
  );
}

// ─── Modal ───────────────────────────────────────────────────────────────
export function Modal({
  titulo,
  aberto,
  aoFechar,
  children,
  largura = 'max-w-lg',
}: {
  titulo: string;
  aberto: boolean;
  aoFechar: () => void;
  children: ReactNode;
  largura?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      className={cx(
        'm-auto w-[calc(100%-2rem)] rounded-cartao border border-borda bg-cartao p-0 text-texto shadow-2xl backdrop:bg-texto/40',
        largura,
      )}
    >
      {aberto && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between border-b border-borda px-6 py-4">
            <h2 className="font-titulo text-lg font-bold">{titulo}</h2>
            <button onClick={aoFechar} className="rounded-lg p-1 text-texto-suave hover:bg-suave" aria-label="Fechar">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}
