import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, query } from '../api/cliente';
import type { Funcionario, QuadroJornadas, Registro } from '../api/tipos';
import { useCarregar } from '../api/useCarregar';
import { TabelaRegistros } from '../componentes/TabelaRegistros';
import { CabecalhoPagina, Campo, Carregando, Cartao, ErroCarregar, Etiqueta, Vazio } from '../componentes/ui';
import { duracao, hojeIso, inicioDoMes, ROTULO_LOCAL, somarDias } from '../util/formatar';

/** Histórico individual com coordenadas, precisão e distância (RF017), mais o resumo da jornada. */
export function FuncionarioDetalhe() {
  const { id } = useParams();
  const hoje = hojeIso();
  const [inicio, setInicio] = useState(inicioDoMes(hoje));
  const [ate, setAte] = useState(hoje);
  const fim = somarDias(ate, 1);

  const funcionario = useCarregar(() => api.get<Funcionario>(`/funcionarios/${id}`), [id]);
  const registros = useCarregar(
    () => api.get<Registro[]>(`/funcionarios/${id}/registros${query({ inicio, fim })}`),
    [id, inicio, fim],
  );
  const jornada = useCarregar(
    () => api.get<QuadroJornadas>(`/jornadas${query({ inicio, fim, funcionario_id: id })}`),
    [id, inicio, fim],
  );

  if (funcionario.carregando) return <Carregando />;
  if (funcionario.erro || !funcionario.dados) {
    return <ErroCarregar mensagem={funcionario.erro ?? 'Funcionário não encontrado.'} />;
  }
  const f = funcionario.dados;
  const resumo = jornada.dados?.funcionarios[0];

  return (
    <>
      <Link to="/funcionarios" className="mb-4 inline-block text-sm text-texto-suave hover:text-primaria">
        ← Funcionários
      </Link>
      <CabecalhoPagina
        titulo={f.nome}
        descricao={
          <>
            {f.cargo} · matrícula {f.matricula} · {f.email}
            {!f.ativo && (
              <span className="ml-2">
                <Etiqueta tom="perigo">Desativado</Etiqueta>
              </span>
            )}
          </>
        }
      />

      <div className="mb-4 grid gap-4 md:grid-cols-[2fr_1fr]">
        <Cartao className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
          <Indicador rotulo="Horas no período" valor={resumo ? duracao(resumo.trabalhado_min) : '…'} />
          <Indicador rotulo="Horas extras" valor={resumo ? duracao(resumo.extras_min) : '…'} tom="sucesso" />
          <Indicador rotulo="Faltas" valor={resumo ? String(resumo.faltas) : '…'} tom={resumo?.faltas ? 'perigo' : undefined} />
          <Indicador
            rotulo="Inconsistências"
            valor={resumo ? String(resumo.inconsistencias) : '…'}
            tom={resumo?.inconsistencias ? 'alerta' : undefined}
          />
        </Cartao>
        <Cartao className="p-5 text-sm">
          <div className="mb-2 font-titulo font-semibold">Jornada e locais</div>
          <p className="text-texto-suave">
            {f.carga_horaria_diaria == null ? (
              <Etiqueta tom="alerta">Sem carga horária: cadastro incompleto</Etiqueta>
            ) : (
              <>
                {duracao(Math.round(f.carga_horaria_diaria * 60))} por dia · {f.dias_trabalho.join(', ')}
              </>
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {f.locais.map((l) => (
              <Etiqueta key={l.id} tom="primaria">
                {l.nome} · {ROTULO_LOCAL[l.tipo]}
              </Etiqueta>
            ))}
          </div>
        </Cartao>
      </div>

      <Cartao>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-borda p-4">
          <h2 className="font-titulo text-lg font-bold">Histórico de batidas</h2>
          <div className="flex gap-3">
            <Campo rotulo="De" type="date" value={inicio} max={ate} onChange={(e) => setInicio(e.target.value)} className="w-44" />
            <Campo rotulo="Até" type="date" value={ate} min={inicio} onChange={(e) => setAte(e.target.value)} className="w-44" />
          </div>
        </div>
        {registros.carregando ? (
          <Carregando />
        ) : registros.erro ? (
          <ErroCarregar mensagem={registros.erro} tentarDeNovo={registros.recarregar} />
        ) : !registros.dados?.length ? (
          <Vazio />
        ) : (
          <TabelaRegistros registros={registros.dados} mostrarFuncionario={false} mostrarData mostrarCoordenadas />
        )}
      </Cartao>
    </>
  );
}

function Indicador({ rotulo, valor, tom }: { rotulo: string; valor: string; tom?: 'sucesso' | 'perigo' | 'alerta' }) {
  const cor = tom === 'sucesso' ? 'text-sucesso-escuro' : tom === 'perigo' ? 'text-perigo-escuro' : tom === 'alerta' ? 'text-alerta-escuro' : '';
  return (
    <div>
      <div className="text-xs text-texto-suave">{rotulo}</div>
      <div className={`mt-1 font-titulo text-2xl font-bold tabular-nums ${cor}`}>{valor}</div>
    </div>
  );
}
