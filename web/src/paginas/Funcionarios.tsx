import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api, ErroApi, query } from '../api/cliente';
import type { DadosFuncionario, Funcionario, Local, SiglaDia } from '../api/tipos';
import { useCarregar } from '../api/useCarregar';
import { Confirmar } from '../componentes/Confirmar';
import { Alerta, Botao, CabecalhoPagina, Campo, Carregando, Cartao, ErroCarregar, Etiqueta, Modal, Tabela, Vazio } from '../componentes/ui';
import { DIAS, duracao, ROTULO_LOCAL } from '../util/formatar';

/** Cadastro de funcionários com vínculo a um ou mais locais (RF004, RF006). */
export function Funcionarios() {
  const [busca, setBusca] = useState('');
  const [q, setQ] = useState('');
  const [inativos, setInativos] = useState(false);
  const [editando, setEditando] = useState<Funcionario | 'novo' | null>(null);
  const [desativando, setDesativando] = useState<Funcionario | null>(null);

  // Espera o usuário parar de digitar antes de buscar.
  useEffect(() => {
    const t = setTimeout(() => setQ(busca.trim()), 300);
    return () => clearTimeout(t);
  }, [busca]);

  const lista = useCarregar(
    () => api.get<Funcionario[]>(`/funcionarios${query({ q, incluir_inativos: inativos })}`),
    [q, inativos],
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Funcionários"
        descricao="Quem bate o ponto pelo app. Cada funcionário precisa de pelo menos um local autorizado."
        acoes={<Botao onClick={() => setEditando('novo')}>+ Novo funcionário</Botao>}
      />

      <Cartao className="mb-4 flex flex-wrap items-end gap-4 p-4">
        <Campo
          rotulo="Buscar"
          type="search"
          placeholder="Nome, e-mail ou matrícula"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="min-w-64 flex-1"
        />
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-borda px-3 text-sm font-semibold">
          <input type="checkbox" checked={inativos} onChange={(e) => setInativos(e.target.checked)} className="h-4 w-4 accent-primaria" />
          Mostrar desativados
        </label>
      </Cartao>

      <Cartao>
        {lista.carregando ? (
          <Carregando />
        ) : lista.erro ? (
          <ErroCarregar mensagem={lista.erro} tentarDeNovo={lista.recarregar} />
        ) : !lista.dados?.length ? (
          <Vazio
            texto={q ? 'Nenhum funcionário encontrado.' : 'Nenhum funcionário cadastrado.'}
            acao={!q && <Botao onClick={() => setEditando('novo')}>Cadastrar o primeiro</Botao>}
          />
        ) : (
          <Tabela cabecalho={['Funcionário', 'Matrícula', 'Cargo', 'Jornada', 'Locais autorizados', 'Situação', '']}>
            {lista.dados.map((f) => (
              <tr key={f.id} className={f.ativo ? 'hover:bg-fundo/60' : 'opacity-60'}>
                <td className="px-4 py-3">
                  <Link to={`/funcionarios/${f.id}`} className="font-medium hover:text-primaria hover:underline">
                    {f.nome}
                  </Link>
                  <div className="text-xs text-texto-suave">{f.email}</div>
                </td>
                <td className="px-4 py-3 tabular-nums">{f.matricula}</td>
                <td className="px-4 py-3">{f.cargo}</td>
                <td className="px-4 py-3 text-xs whitespace-nowrap">
                  {f.carga_horaria_diaria == null ? (
                    <Etiqueta tom="alerta">Sem carga</Etiqueta>
                  ) : (
                    <span className="font-semibold">{duracao(Math.round(f.carga_horaria_diaria * 60))}/dia</span>
                  )}
                  <div className="text-texto-suave">{f.dias_trabalho.join(' ')}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {f.locais.length ? (
                      f.locais.map((l) => (
                        <Etiqueta key={l.id} tom="primaria">
                          {l.nome}
                        </Etiqueta>
                      ))
                    ) : (
                      <Etiqueta tom="perigo">Nenhum local ativo</Etiqueta>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Etiqueta tom={f.ativo ? 'sucesso' : 'neutro'}>{f.ativo ? 'Ativo' : 'Desativado'}</Etiqueta>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {f.ativo && (
                    <>
                      <Botao variante="fantasma" className="h-8 px-2" onClick={() => setEditando(f)}>
                        Editar
                      </Botao>
                      <Botao variante="fantasma" className="h-8 px-2 hover:text-perigo-escuro" onClick={() => setDesativando(f)}>
                        Desativar
                      </Botao>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </Tabela>
        )}
      </Cartao>

      <Modal
        titulo={editando === 'novo' ? 'Novo funcionário' : 'Editar funcionário'}
        aberto={editando !== null}
        aoFechar={() => setEditando(null)}
        largura="max-w-2xl"
      >
        {editando !== null && (
          <FormFuncionario
            funcionario={editando === 'novo' ? null : editando}
            aoSalvar={() => {
              setEditando(null);
              lista.recarregar();
            }}
            aoCancelar={() => setEditando(null)}
          />
        )}
      </Modal>

      <Confirmar
        titulo="Desativar funcionário"
        aberto={desativando !== null}
        aoFechar={() => setDesativando(null)}
        rotuloConfirmar="Desativar"
        aoConfirmar={async () => {
          await api.del(`/funcionarios/${desativando!.id}`);
          lista.recarregar();
        }}
      >
        <strong className="text-texto">{desativando?.nome}</strong> perde o acesso ao app imediatamente. As batidas já
        registradas continuam guardadas e aparecem nas consultas.
      </Confirmar>
    </>
  );
}

function FormFuncionario({
  funcionario,
  aoSalvar,
  aoCancelar,
}: {
  funcionario: Funcionario | null;
  aoSalvar: () => void;
  aoCancelar: () => void;
}) {
  const novo = funcionario === null;
  const locais = useCarregar(() => api.get<Local[]>('/locais'), []);
  const [dados, setDados] = useState<DadosFuncionario>(() => ({
    nome: funcionario?.nome ?? '',
    email: funcionario?.email ?? '',
    matricula: funcionario?.matricula ?? '',
    cargo: funcionario?.cargo ?? '',
    carga_horaria_diaria: funcionario ? funcionario.carga_horaria_diaria : 8,
    dias_trabalho: funcionario?.dias_trabalho ?? ['SEG', 'TER', 'QUA', 'QUI', 'SEX'],
    locais: funcionario?.locais.map((l) => l.id) ?? [],
    senha: '',
  }));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const mudar = <K extends keyof DadosFuncionario>(campo: K, valor: DadosFuncionario[K]) => {
    setDados((d) => ({ ...d, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: '' }));
    setErroGeral(null);
  };
  const alternar = <T,>(lista: T[], item: T) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErroGeral(null);
    setErros({});
    const { senha, ...resto } = dados;
    try {
      if (novo) await api.post('/funcionarios', { ...resto, senha });
      else await api.put(`/funcionarios/${funcionario.id}`, resto);
      aoSalvar();
    } catch (err) {
      if (err instanceof ErroApi) {
        setErros(err.porCampo);
        setErroGeral(err.message);
      } else setErroGeral('Não foi possível salvar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Nome completo" value={dados.nome} onChange={(e) => mudar('nome', e.target.value)} erro={erros.nome} className="sm:col-span-2" />
        <Campo rotulo="E-mail (login no app)" type="email" value={dados.email} onChange={(e) => mudar('email', e.target.value)} erro={erros.email} />
        <Campo rotulo="Matrícula" value={dados.matricula} onChange={(e) => mudar('matricula', e.target.value)} erro={erros.matricula} />
        <Campo rotulo="Cargo" value={dados.cargo} onChange={(e) => mudar('cargo', e.target.value)} erro={erros.cargo} />
        <Campo
          rotulo="Carga horária diária (horas)"
          type="number"
          step="0.5"
          min="0.5"
          max="24"
          value={dados.carga_horaria_diaria ?? ''}
          onChange={(e) => mudar('carga_horaria_diaria', e.target.value === '' ? null : Number(e.target.value))}
          erro={erros.carga_horaria_diaria}
          ajuda="Deixe vazio se ainda não souber (não calcula hora extra)."
        />
        {novo && (
          <Campo
            rotulo="Senha inicial"
            type="password"
            autoComplete="new-password"
            value={dados.senha}
            onChange={(e) => mudar('senha', e.target.value)}
            erro={erros.senha}
            ajuda="Mínimo de 6 caracteres. Entregue ao funcionário."
          />
        )}
      </div>

      <fieldset>
        <legend className="mb-1.5 font-titulo text-[13px] font-semibold">Dias de trabalho</legend>
        <div className="flex flex-wrap gap-2">
          {DIAS.map((d) => {
            const marcado = dados.dias_trabalho.includes(d.sigla);
            return (
              <label
                key={d.sigla}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold select-none ${
                  marcado ? 'border-primaria bg-secundaria text-primaria' : 'border-borda text-texto-suave'
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={marcado}
                  onChange={() => mudar('dias_trabalho', alternar<SiglaDia>(dados.dias_trabalho, d.sigla))}
                />
                {d.rotulo}
              </label>
            );
          })}
        </div>
        {erros.dias_trabalho && <p className="mt-1 text-xs text-perigo-escuro">{erros.dias_trabalho}</p>}
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 font-titulo text-[13px] font-semibold">Locais autorizados</legend>
        {locais.carregando ? (
          <p className="text-sm text-texto-suave">Carregando locais...</p>
        ) : !locais.dados?.length ? (
          <Alerta tom="alerta">
            Cadastre um local autorizado antes. <Link to="/locais" className="underline">Ir para Locais</Link>
          </Alerta>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {locais.dados.map((l) => {
              const marcado = dados.locais.includes(l.id);
              return (
                <label
                  key={l.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${
                    marcado ? 'border-primaria bg-secundaria/60' : 'border-borda'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={marcado}
                    onChange={() => mudar('locais', alternar(dados.locais, l.id))}
                    className="mt-0.5 h-4 w-4 accent-primaria"
                  />
                  <span>
                    <span className="block font-semibold">{l.nome}</span>
                    <span className="text-xs text-texto-suave">
                      {ROTULO_LOCAL[l.tipo]} · raio {l.raio_metros} m
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}
        {erros.locais && <p className="mt-1 text-xs text-perigo-escuro">{erros.locais}</p>}
      </fieldset>

      {erroGeral && Object.values(erros).every((v) => !v) && <Alerta>{erroGeral}</Alerta>}

      <div className="flex justify-end gap-2 border-t border-borda pt-4">
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
        <Botao type="submit" carregando={enviando}>
          {novo ? 'Cadastrar' : 'Salvar alterações'}
        </Botao>
      </div>
    </form>
  );
}
