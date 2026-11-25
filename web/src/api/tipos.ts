/** Tipos das respostas da API (backend/src/modules). */

export type Perfil = 'FUNCIONARIO' | 'GESTOR_RH';
export type TipoMarcacao = 'ENTRADA' | 'INICIO_INTERVALO' | 'FIM_INTERVALO' | 'SAIDA';
export type Situacao = 'ACEITO' | 'RECUSADO';
export type TipoLocal = 'SEDE' | 'UNIDADE' | 'HOME_OFFICE';
export type StatusDia = 'OK' | 'FALTA' | 'INCOMPLETO' | 'EM_ANDAMENTO' | 'FOLGA';
export type SiglaDia = 'DOM' | 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  empresa: string;
  cargo: string | null;
  perfil: Perfil;
}

export interface Empresa {
  id: number;
  nome: string;
  cnpj: string;
  endereco_sede: string;
  ativo: boolean;
}

export interface LocalResumo {
  id: number;
  nome: string;
  tipo: TipoLocal;
}

export interface Local extends LocalResumo {
  endereco: string;
  latitude: number;
  longitude: number;
  raio_metros: number;
  ativo: boolean;
  funcionarios_vinculados: number;
}

export interface LocalDetalhe extends Local {
  funcionarios: { id: number; nome: string; matricula: string }[];
}

export interface DadosLocal {
  nome: string;
  tipo: TipoLocal;
  endereco: string;
  latitude: number;
  longitude: number;
  raio_metros: number;
}

export interface Funcionario {
  id: number;
  usuario_id: number;
  nome: string;
  email: string;
  matricula: string;
  cargo: string;
  carga_horaria_diaria: number | null;
  dias_trabalho: SiglaDia[];
  ativo: boolean;
  locais: LocalResumo[];
}

export interface DadosFuncionario {
  nome: string;
  email: string;
  matricula: string;
  cargo: string;
  carga_horaria_diaria: number | null;
  dias_trabalho: SiglaDia[];
  locais: number[];
  senha?: string;
}

export interface Registro {
  id: number;
  tipo: TipoMarcacao;
  data_hora_servidor: string;
  situacao: Situacao;
  local_id: number | null;
  local_nome: string | null;
  distancia_metros: number | null;
  latitude: number;
  longitude: number;
  precisao_metros: number | null;
  funcionario_id: number;
  funcionario_nome: string;
  matricula: string;
}

export interface DiaJornada {
  data: string;
  trabalhado_min: number;
  extra_min: number;
  status: StatusDia;
  recusadas: number;
  inconsistente: boolean;
}

export interface JornadaFuncionario {
  funcionario_id: number;
  nome: string;
  matricula: string;
  cargo: string;
  carga_diaria_min: number | null;
  cadastro_incompleto: boolean;
  trabalhado_min: number;
  extras_min: number;
  faltas: number;
  inconsistencias: number;
  dias_trabalhados: number;
  pendente: boolean;
  dias: DiaJornada[];
}

export interface QuadroJornadas {
  inicio: string;
  fim: string;
  funcionarios: JornadaFuncionario[];
}

export interface ErroApiCorpo {
  erro: string;
  mensagem: string;
  detalhes?: unknown;
}
