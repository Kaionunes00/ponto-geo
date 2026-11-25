import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, query } from '../api/cliente';
import type { Funcionario, Registro } from '../api/tipos';
import { useCarregar } from '../api/useCarregar';
import { TabelaRegistros } from '../componentes/TabelaRegistros';
import { Botao, CabecalhoPagina, Campo, Carregando, Cartao, ErroCarregar, Selecao, Vazio } from '../componentes/ui';
import { dataBr, hojeIso, hora, somarDias } from '../util/formatar';

type Modo = 'dia' | 'periodo';

/** Tela inicial do Gestor/RH: batidas da equipe com filtros (RF016). Filtros ficam na URL. */
export function Registros() {
  const [params, setParams] = useSearchParams();
  const hoje = hojeIso();
  const modo: Modo = params.get('modo') === 'periodo' ? 'periodo' : 'dia';
  const data = params.get('data') ?? hoje;
  const inicio = params.get('inicio') ?? somarDias(hoje, -6);
  const ate = params.get('ate') ?? hoje; // inclusivo na tela; a API recebe fim = ate + 1 dia
  const situacao = params.get('situacao') ?? '';
  const funcionarioId = params.get('funcionario_id') ?? '';

  const alterar = (novos: Record<string, string>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(novos)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    setParams(p, { replace: true });
  };

  const funcionarios = useCarregar(() => api.get<Funcionario[]>('/funcionarios?incluir_inativos=true'), []);
  const periodo = modo === 'dia' ? { data } : { inicio, fim: somarDias(ate, 1) };
  const registros = useCarregar(
    () => api.get<Registro[]>(`/registros${query({ ...periodo, situacao, funcionario_id: funcionarioId })}`),
    [modo, data, inicio, ate, situacao, funcionarioId],
  );

  const lista = registros.dados ?? [];
  const recusadas = lista.filter((r) => r.situacao === 'RECUSADO').length;
  const [atualizadoEm, setAtualizadoEm] = useState(() => new Date());

  const titulo = modo === 'dia' ? (data === hoje ? 'Batidas de hoje' : `Batidas de ${dataBr(data)}`) : 'Batidas do período';

  return (
    <>
      <CabecalhoPagina
        titulo={titulo}
        descricao="Todas as batidas da equipe, aceitas e recusadas, com o local e a distância validados pelo servidor."
        acoes={
          <Botao
            variante="secundario"
            onClick={() => {
              registros.recarregar();
              setAtualizadoEm(new Date());
            }}
          >
            Atualizar
          </Botao>
        }
      />

      <Cartao className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <span className="mb-1.5 block font-titulo text-[13px] font-semibold">Ver</span>
            <div className="flex rounded-xl bg-suave p-1" role="group">
              {(['dia', 'periodo'] as Modo[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => alterar({ modo: m === 'dia' ? '' : 'periodo' })}
                  aria-pressed={modo === m}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${modo === m ? 'bg-cartao text-texto shadow-sm' : 'text-texto-suave'}`}
                >
                  {m === 'dia' ? 'Um dia' : 'Período'}
                </button>
              ))}
            </div>
          </div>

          {modo === 'dia' ? (
            <Campo rotulo="Data" type="date" value={data} max={hoje} onChange={(e) => alterar({ data: e.target.value })} className="w-44" />
          ) : (
            <>
              <Campo rotulo="De" type="date" value={inicio} max={ate} onChange={(e) => alterar({ inicio: e.target.value })} className="w-44" />
              <Campo rotulo="Até" type="date" value={ate} min={inicio} onChange={(e) => alterar({ ate: e.target.value })} className="w-44" />
            </>
          )}

          <Selecao rotulo="Situação" value={situacao} onChange={(e) => alterar({ situacao: e.target.value })} className="w-40">
            <option value="">Todas</option>
            <option value="ACEITO">Aceitas</option>
            <option value="RECUSADO">Recusadas</option>
          </Selecao>

          <Selecao
            rotulo="Funcionário"
            value={funcionarioId}
            onChange={(e) => alterar({ funcionario_id: e.target.value })}
            className="min-w-56 flex-1"
          >
            <option value="">Todos</option>
            {(funcionarios.dados ?? []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
                {f.ativo ? '' : ' (desativado)'}
              </option>
            ))}
          </Selecao>
        </div>
      </Cartao>

      <Cartao>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-borda px-4 py-3 text-sm">
          <span>
            <strong className="font-titulo">{lista.length}</strong> <span className="text-texto-suave">batidas</span>
          </span>
          <span>
            <strong className="font-titulo text-sucesso-escuro">{lista.length - recusadas}</strong>{' '}
            <span className="text-texto-suave">aceitas</span>
          </span>
          <span>
            <strong className="font-titulo text-perigo-escuro">{recusadas}</strong>{' '}
            <span className="text-texto-suave">recusadas</span>
          </span>
          <span className="ml-auto text-xs text-texto-suave">
            Atualizado às {hora(atualizadoEm.toISOString())}
          </span>
        </div>
        {registros.carregando ? (
          <Carregando />
        ) : registros.erro ? (
          <ErroCarregar mensagem={registros.erro} tentarDeNovo={registros.recarregar} />
        ) : lista.length === 0 ? (
          <Vazio />
        ) : (
          <TabelaRegistros registros={lista} mostrarData={modo === 'periodo'} />
        )}
      </Cartao>
    </>
  );
}
