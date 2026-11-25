import { Fragment, useState } from 'react';
import { Link } from 'react-router';
import { api, query } from '../api/cliente';
import type { JornadaFuncionario, QuadroJornadas, StatusDia } from '../api/tipos';
import { useCarregar } from '../api/useCarregar';
import { CabecalhoPagina, Campo, Carregando, Cartao, ErroCarregar, Etiqueta, Tabela, Vazio } from '../componentes/ui';
import { diaSemana, duracao, hojeIso, inicioDoMes, ROTULO_STATUS, somarDias } from '../util/formatar';

const TOM_STATUS: Record<StatusDia, 'sucesso' | 'perigo' | 'alerta' | 'primaria' | 'neutro'> = {
  OK: 'sucesso',
  FALTA: 'perigo',
  INCOMPLETO: 'alerta',
  EM_ANDAMENTO: 'primaria',
  FOLGA: 'neutro',
};

/** Quadro-resumo por funcionário: horas, extras, faltas e inconsistências (RF018, RF019). */
export function Jornadas() {
  const hoje = hojeIso();
  const [inicio, setInicio] = useState(inicioDoMes(hoje));
  const [ate, setAte] = useState(hoje);
  const [soPendencias, setSoPendencias] = useState(false);
  const [aberto, setAberto] = useState<number | null>(null);

  const quadro = useCarregar(
    () =>
      api.get<QuadroJornadas>(`/jornadas${query({ inicio, fim: somarDias(ate, 1), so_pendencias: soPendencias })}`),
    [inicio, ate, soPendencias],
  );
  const linhas = quadro.dados?.funcionarios ?? [];

  return (
    <>
      <CabecalhoPagina
        titulo="Jornadas"
        descricao="Horas trabalhadas e extras calculadas só com batidas aceitas. Falta: dia de trabalho sem batida aceita. Inconsistência: sequência incompleta ou tentativa recusada."
      />

      <Cartao className="mb-4 flex flex-wrap items-end gap-4 p-4">
        <Campo rotulo="De" type="date" value={inicio} max={ate} onChange={(e) => setInicio(e.target.value)} className="w-44" />
        <Campo rotulo="Até" type="date" value={ate} min={inicio} max={hoje} onChange={(e) => setAte(e.target.value)} className="w-44" />
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-borda px-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={soPendencias}
            onChange={(e) => setSoPendencias(e.target.checked)}
            className="h-4 w-4 accent-primaria"
          />
          Só pendências
        </label>
      </Cartao>

      <Cartao>
        {quadro.carregando ? (
          <Carregando />
        ) : quadro.erro ? (
          <ErroCarregar mensagem={quadro.erro} tentarDeNovo={quadro.recarregar} />
        ) : linhas.length === 0 ? (
          <Vazio texto={soPendencias ? 'Nenhuma pendência no período.' : 'Nenhum funcionário ativo.'} />
        ) : (
          <Tabela cabecalho={['Funcionário', 'Carga diária', 'Horas', 'Extras', 'Faltas', 'Inconsistências', 'Situação', '']}>
            {linhas.map((l) => (
              <Fragment key={l.funcionario_id}>
                <tr className="hover:bg-fundo/60">
                  <td className="px-4 py-3">
                    <Link to={`/funcionarios/${l.funcionario_id}`} className="font-medium hover:text-primaria hover:underline">
                      {l.nome}
                    </Link>
                    <div className="text-xs text-texto-suave">
                      {l.cargo} · {l.matricula}
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {l.cadastro_incompleto ? <Etiqueta tom="alerta">Sem carga</Etiqueta> : duracao(l.carga_diaria_min)}
                  </td>
                  <td className="px-4 py-3 font-titulo font-semibold tabular-nums">{duracao(l.trabalhado_min)}</td>
                  <td className="px-4 py-3 tabular-nums text-sucesso-escuro">{l.extras_min ? `+${duracao(l.extras_min)}` : '—'}</td>
                  <td className={`px-4 py-3 tabular-nums ${l.faltas ? 'font-semibold text-perigo-escuro' : 'text-texto-suave'}`}>{l.faltas}</td>
                  <td className={`px-4 py-3 tabular-nums ${l.inconsistencias ? 'font-semibold text-alerta-escuro' : 'text-texto-suave'}`}>
                    {l.inconsistencias}
                  </td>
                  <td className="px-4 py-3">
                    <Etiqueta tom={l.pendente ? 'alerta' : 'sucesso'}>{l.pendente ? 'Pendente' : 'Em dia'}</Etiqueta>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setAberto(aberto === l.funcionario_id ? null : l.funcionario_id)}
                      aria-expanded={aberto === l.funcionario_id}
                      className="rounded-lg px-2 py-1 text-sm font-semibold text-primaria hover:bg-secundaria"
                    >
                      {aberto === l.funcionario_id ? 'Fechar' : 'Ver dias'}
                    </button>
                  </td>
                </tr>
                {aberto === l.funcionario_id && (
                  <tr>
                    <td colSpan={8} className="bg-fundo px-4 py-4">
                      <Dias linha={l} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </Tabela>
        )}
      </Cartao>
    </>
  );
}

function Dias({ linha }: { linha: JornadaFuncionario }) {
  if (!linha.dias.length) return <p className="text-sm text-texto-suave">Nenhum dia de trabalho no período.</p>;
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {linha.dias.map((d) => (
        <div key={d.data} className="flex items-center justify-between gap-3 rounded-xl border border-borda bg-cartao px-3 py-2 text-sm">
          <div>
            <div className="font-titulo font-semibold capitalize">{diaSemana(d.data)}</div>
            <div className="text-xs text-texto-suave tabular-nums">
              {duracao(d.trabalhado_min)}
              {d.extra_min > 0 && <span className="text-sucesso-escuro"> · +{duracao(d.extra_min)}</span>}
              {d.recusadas > 0 && <span className="text-perigo-escuro"> · {d.recusadas} recusada(s)</span>}
            </div>
          </div>
          <Etiqueta tom={TOM_STATUS[d.status]}>{ROTULO_STATUS[d.status]}</Etiqueta>
        </div>
      ))}
    </div>
  );
}
