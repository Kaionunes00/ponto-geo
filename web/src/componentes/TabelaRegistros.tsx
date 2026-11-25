import { Link } from 'react-router';
import type { Registro } from '../api/tipos';
import { dataCurta, hora, metros, ROTULO_TIPO } from '../util/formatar';
import { Etiqueta, Tabela } from './ui';

/** Lista de batidas com os dados de auditoria (RF012). Recusadas ficam destacadas. */
export function TabelaRegistros({
  registros,
  mostrarFuncionario = true,
  mostrarData = false,
  mostrarCoordenadas = false,
}: {
  registros: Registro[];
  mostrarFuncionario?: boolean;
  mostrarData?: boolean;
  mostrarCoordenadas?: boolean;
}) {
  const cabecalho = [
    mostrarData ? 'Data e hora' : 'Hora',
    ...(mostrarFuncionario ? ['Funcionário'] : []),
    'Tipo',
    'Local considerado',
    'Distância',
    'Precisão GPS',
    ...(mostrarCoordenadas ? ['Coordenadas'] : []),
    'Situação',
  ];

  return (
    <Tabela cabecalho={cabecalho}>
      {registros.map((r) => {
        const recusado = r.situacao === 'RECUSADO';
        return (
          <tr key={r.id} className={recusado ? 'bg-perigo/[0.04]' : 'hover:bg-fundo/60'}>
            <td className="px-4 py-3 font-titulo font-semibold tabular-nums whitespace-nowrap">
              {mostrarData && <span className="mr-2 font-normal text-texto-suave">{dataCurta(r.data_hora_servidor)}</span>}
              {hora(r.data_hora_servidor)}
            </td>
            {mostrarFuncionario && (
              <td className="px-4 py-3">
                <Link to={`/funcionarios/${r.funcionario_id}`} className="font-medium hover:text-primaria hover:underline">
                  {r.funcionario_nome}
                </Link>
                <div className="text-xs text-texto-suave">{r.matricula}</div>
              </td>
            )}
            <td className="px-4 py-3 whitespace-nowrap">{ROTULO_TIPO[r.tipo]}</td>
            <td className="px-4 py-3">{r.local_nome ?? '—'}</td>
            <td className={`px-4 py-3 tabular-nums whitespace-nowrap ${recusado ? 'font-semibold text-perigo-escuro' : ''}`}>
              {metros(r.distancia_metros)}
            </td>
            <td className="px-4 py-3 tabular-nums whitespace-nowrap text-texto-suave">
              {r.precisao_metros == null ? '—' : `± ${metros(r.precisao_metros)}`}
            </td>
            {mostrarCoordenadas && (
              <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-texto-suave">
                <a
                  href={`https://www.google.com/maps?q=${r.latitude},${r.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-primaria hover:underline"
                  title="Abrir no mapa"
                >
                  {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}
                </a>
              </td>
            )}
            <td className="px-4 py-3">
              <Etiqueta tom={recusado ? 'perigo' : 'sucesso'}>{recusado ? 'Recusado' : 'Aceito'}</Etiqueta>
            </td>
          </tr>
        );
      })}
    </Tabela>
  );
}
