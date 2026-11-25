import type { ErroApiCorpo } from './tipos';

const BASE = import.meta.env.VITE_API_URL ?? '/api';
const CHAVE_TOKEN = 'ponto_geo_token';

/** Erro vindo da API (`{ erro, mensagem, detalhes }`) ou de conexão. */
export class ErroApi extends Error {
  constructor(
    public readonly status: number,
    public readonly codigo: string,
    mensagem: string,
    public readonly detalhes?: unknown,
  ) {
    super(mensagem);
  }

  /** Erros de validação por campo: { campo: mensagem }. */
  get porCampo(): Record<string, string> {
    if (!Array.isArray(this.detalhes)) return {};
    const mapa: Record<string, string> = {};
    for (const d of this.detalhes as { campo?: string; mensagem?: string }[]) {
      if (d?.campo && d.mensagem && !mapa[d.campo.split('.')[0]]) mapa[d.campo.split('.')[0]] = d.mensagem;
    }
    return mapa;
  }
}

// A sessão vale enquanto a aba estiver aberta (sessionStorage).
export const sessao = {
  token: () => sessionStorage.getItem(CHAVE_TOKEN),
  salvar: (token: string) => sessionStorage.setItem(CHAVE_TOKEN, token),
  limpar: () => sessionStorage.removeItem(CHAVE_TOKEN),
};

let aoExpirar: (mensagem: string) => void = () => {};
/** Registrado pelo AuthProvider: o que fazer quando a API responde 401. */
export function quandoSessaoExpirar(fn: (mensagem: string) => void) {
  aoExpirar = fn;
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'DELETE';

async function requisitar<T>(metodo: Metodo, caminho: string, corpo?: unknown): Promise<T> {
  const token = sessao.token();
  let res: Response;
  try {
    res = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'SEM_CONEXAO', 'Não foi possível conectar ao servidor.');
  }

  const texto = await res.text();
  let dados: unknown = null;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = null;
  }

  if (!res.ok) {
    const e = (dados ?? {}) as Partial<ErroApiCorpo>;
    const erro = new ErroApi(
      res.status,
      e.erro ?? 'ERRO',
      e.mensagem ?? (res.status >= 500 ? 'Erro no servidor. Tente novamente.' : 'Algo deu errado.'),
      e.detalhes,
    );
    // 401 fora do login = sessão expirada, token inválido ou usuário desativado.
    if (res.status === 401 && caminho !== '/auth/login') {
      sessao.limpar();
      aoExpirar(erro.message);
    }
    throw erro;
  }
  return dados as T;
}

/** Monta a query string ignorando valores vazios. */
export function query(params: Record<string, string | number | boolean | undefined | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== false) q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const api = {
  get: <T>(caminho: string) => requisitar<T>('GET', caminho),
  post: <T>(caminho: string, corpo?: unknown) => requisitar<T>('POST', caminho, corpo ?? {}),
  put: <T>(caminho: string, corpo: unknown) => requisitar<T>('PUT', caminho, corpo),
  del: (caminho: string) => requisitar<null>('DELETE', caminho),
};
