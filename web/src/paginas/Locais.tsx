import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api, ErroApi, query } from '../api/cliente';
import type { DadosLocal, Local, TipoLocal } from '../api/tipos';
import { useCarregar } from '../api/useCarregar';
import { Confirmar } from '../componentes/Confirmar';
import { MapaLocal } from '../componentes/MapaLocal';
import { Alerta, Botao, CabecalhoPagina, Campo, Carregando, Cartao, ErroCarregar, Etiqueta, Modal, Selecao, Tabela, Vazio } from '../componentes/ui';
import { ROTULO_LOCAL } from '../util/formatar';

/** Locais autorizados: coordenada + raio onde o ponto é aceito (RF005, RNF009). */
export function Locais() {
  const [inativos, setInativos] = useState(false);
  const [editando, setEditando] = useState<Local | 'novo' | null>(null);
  const [excluindo, setExcluindo] = useState<Local | null>(null);
  const lista = useCarregar(() => api.get<Local[]>(`/locais${query({ incluir_inativos: inativos })}`), [inativos]);

  return (
    <>
      <CabecalhoPagina
        titulo="Locais autorizados"
        descricao="O ponto é aceito quando o celular está dentro do raio de um dos locais vinculados ao funcionário."
        acoes={<Botao onClick={() => setEditando('novo')}>+ Novo local</Botao>}
      />

      <div className="mb-4 flex justify-end">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-texto-suave">
          <input type="checkbox" checked={inativos} onChange={(e) => setInativos(e.target.checked)} className="h-4 w-4 accent-primaria" />
          Mostrar desativados
        </label>
      </div>

      <Cartao>
        {lista.carregando ? (
          <Carregando />
        ) : lista.erro ? (
          <ErroCarregar mensagem={lista.erro} tentarDeNovo={lista.recarregar} />
        ) : !lista.dados?.length ? (
          <Vazio texto="Nenhum local cadastrado." acao={<Botao onClick={() => setEditando('novo')}>Cadastrar o primeiro</Botao>} />
        ) : (
          <Tabela cabecalho={['Local', 'Tipo', 'Coordenadas', 'Raio', 'Funcionários', 'Situação', '']}>
            {lista.dados.map((l) => (
              <tr key={l.id} className={l.ativo ? 'hover:bg-fundo/60' : 'opacity-60'}>
                <td className="px-4 py-3">
                  <div className="font-medium whitespace-nowrap">{l.nome}</div>
                  <div className="max-w-64 truncate text-xs text-texto-suave" title={l.endereco}>
                    {l.endereco}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Etiqueta tom={l.tipo === 'HOME_OFFICE' ? 'alerta' : 'primaria'}>{ROTULO_LOCAL[l.tipo]}</Etiqueta>
                </td>
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-texto-suave">
                  {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}
                </td>
                <td className="px-4 py-3 font-titulo font-semibold tabular-nums">{l.raio_metros} m</td>
                <td className="px-4 py-3 tabular-nums">{l.funcionarios_vinculados}</td>
                <td className="px-4 py-3">
                  <Etiqueta tom={l.ativo ? 'sucesso' : 'neutro'}>{l.ativo ? 'Ativo' : 'Desativado'}</Etiqueta>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {l.ativo && (
                    <>
                      <Botao variante="fantasma" className="h-8 px-2" onClick={() => setEditando(l)}>
                        Editar
                      </Botao>
                      <Botao variante="fantasma" className="h-8 px-2 hover:text-perigo-escuro" onClick={() => setExcluindo(l)}>
                        Excluir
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
        titulo={editando === 'novo' ? 'Novo local autorizado' : 'Editar local'}
        aberto={editando !== null}
        aoFechar={() => setEditando(null)}
        largura="max-w-2xl"
      >
        {editando !== null && (
          <FormLocal
            local={editando === 'novo' ? null : editando}
            aoSalvar={() => {
              setEditando(null);
              lista.recarregar();
            }}
            aoCancelar={() => setEditando(null)}
          />
        )}
      </Modal>

      <Confirmar
        titulo="Excluir local"
        aberto={excluindo !== null}
        aoFechar={() => setExcluindo(null)}
        rotuloConfirmar="Excluir"
        aoConfirmar={async () => {
          await api.del(`/locais/${excluindo!.id}`);
          lista.recarregar();
        }}
        detalheErro={(e) =>
          e.codigo === 'LOCAL_EM_USO' && Array.isArray(e.detalhes) ? (
            <>
              {e.message}
              <ul className="mt-2 list-disc pl-5">
                {(e.detalhes as { id: number; nome: string; matricula: string }[]).map((f) => (
                  <li key={f.id}>
                    <Link to={`/funcionarios/${f.id}`} className="font-semibold underline">
                      {f.nome}
                    </Link>{' '}
                    ({f.matricula})
                  </li>
                ))}
              </ul>
              <p className="mt-2">Edite esses funcionários em Funcionários e tire este local da lista deles.</p>
            </>
          ) : (
            e.message
          )
        }
      >
        <strong className="text-texto">{excluindo?.nome}</strong> deixa de aceitar batidas. O local continua guardado no
        histórico (exclusão lógica). Locais com funcionários vinculados não podem ser excluídos.
      </Confirmar>
    </>
  );
}

function FormLocal({ local, aoSalvar, aoCancelar }: { local: Local | null; aoSalvar: () => void; aoCancelar: () => void }) {
  const [dados, setDados] = useState({
    nome: local?.nome ?? '',
    tipo: (local?.tipo ?? 'SEDE') as TipoLocal,
    endereco: local?.endereco ?? '',
    latitude: local ? String(local.latitude) : '',
    longitude: local ? String(local.longitude) : '',
    raio_metros: local ? String(local.raio_metros) : '100',
  });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [buscandoGps, setBuscandoGps] = useState(false);

  const mudar = (campo: keyof typeof dados, valor: string) => {
    setDados((d) => ({ ...d, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: '' }));
    setErroGeral(null);
  };
  const numero = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));

  function usarMinhaPosicao() {
    if (!navigator.geolocation) return;
    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        mudar('latitude', p.coords.latitude.toFixed(7));
        mudar('longitude', p.coords.longitude.toFixed(7));
        setBuscandoGps(false);
      },
      () => {
        setErroGeral('Não foi possível obter a posição deste computador. Clique no mapa ou digite as coordenadas.');
        setBuscandoGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErroGeral(null);
    setErros({});
    const corpo: DadosLocal = {
      nome: dados.nome,
      tipo: dados.tipo,
      endereco: dados.endereco,
      latitude: numero(dados.latitude) as number,
      longitude: numero(dados.longitude) as number,
      raio_metros: numero(dados.raio_metros) as number,
    };
    try {
      if (local) await api.put(`/locais/${local.id}`, corpo);
      else await api.post('/locais', corpo);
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
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Nome" value={dados.nome} onChange={(e) => mudar('nome', e.target.value)} erro={erros.nome} placeholder="Ex.: Sede, Unidade Centro" />
        <Selecao rotulo="Tipo" value={dados.tipo} onChange={(e) => mudar('tipo', e.target.value)} erro={erros.tipo}>
          <option value="SEDE">Sede</option>
          <option value="UNIDADE">Unidade</option>
          <option value="HOME_OFFICE">Home office</option>
        </Selecao>
        <Campo rotulo="Endereço" value={dados.endereco} onChange={(e) => mudar('endereco', e.target.value)} erro={erros.endereco} className="sm:col-span-2" />
      </div>

      <MapaLocal
        latitude={numero(dados.latitude)}
        longitude={numero(dados.longitude)}
        raio={numero(dados.raio_metros)}
        aoEscolher={(lat, lng) => {
          mudar('latitude', String(lat));
          mudar('longitude', String(lng));
        }}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Campo rotulo="Latitude" inputMode="decimal" value={dados.latitude} onChange={(e) => mudar('latitude', e.target.value)} erro={erros.latitude} placeholder="-3.6936" />
        <Campo rotulo="Longitude" inputMode="decimal" value={dados.longitude} onChange={(e) => mudar('longitude', e.target.value)} erro={erros.longitude} placeholder="-40.3547" />
        <Campo
          rotulo="Raio (metros)"
          type="number"
          min="1"
          step="1"
          value={dados.raio_metros}
          onChange={(e) => mudar('raio_metros', e.target.value)}
          erro={erros.raio_metros}
          ajuda={local ? 'Vale só para as próximas batidas.' : 'Dentro de prédios, o GPS erra mais: comece com 100 m.'}
        />
      </div>
      <button type="button" onClick={usarMinhaPosicao} className="text-sm font-semibold text-primaria hover:underline" disabled={buscandoGps}>
        {buscandoGps ? 'Obtendo posição...' : 'Usar a posição deste computador'}
      </button>

      {erroGeral && Object.values(erros).every((v) => !v) && <Alerta>{erroGeral}</Alerta>}

      <div className="flex justify-end gap-2 border-t border-borda pt-4">
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
        <Botao type="submit" carregando={enviando}>
          {local ? 'Salvar alterações' : 'Cadastrar local'}
        </Botao>
      </div>
    </form>
  );
}
