import { useEffect, useState, type FormEvent } from 'react';
import { api, ErroApi } from '../api/cliente';
import type { Empresa as TEmpresa } from '../api/tipos';
import { useCarregar } from '../api/useCarregar';
import { Confirmar } from '../componentes/Confirmar';
import { Alerta, Botao, CabecalhoPagina, Campo, Carregando, Cartao, ErroCarregar } from '../componentes/ui';
import { cnpjMascara } from '../util/formatar';

/** Dados da empresa (RF003). A empresa e o primeiro Gestor/RH nascem no seed da implantação. */
export function Empresa() {
  const empresa = useCarregar(() => api.get<TEmpresa>('/empresa'), []);
  const [dados, setDados] = useState({ nome: '', cnpj: '', endereco_sede: '' });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ tom: 'sucesso' | 'perigo'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [desativando, setDesativando] = useState(false);

  useEffect(() => {
    if (empresa.dados) {
      setDados({ nome: empresa.dados.nome, cnpj: cnpjMascara(empresa.dados.cnpj), endereco_sede: empresa.dados.endereco_sede });
    }
  }, [empresa.dados]);

  const mudar = (campo: keyof typeof dados, valor: string) => {
    setDados((d) => ({ ...d, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: '' }));
    setMensagem(null);
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErros({});
    setMensagem(null);
    try {
      await api.put('/empresa', dados);
      setMensagem({ tom: 'sucesso', texto: 'Dados da empresa salvos.' });
    } catch (err) {
      if (err instanceof ErroApi) {
        setErros(err.porCampo);
        setMensagem({ tom: 'perigo', texto: err.message });
      }
    } finally {
      setEnviando(false);
    }
  }

  if (empresa.carregando) return <Carregando />;
  if (empresa.erro) return <ErroCarregar mensagem={empresa.erro} tentarDeNovo={empresa.recarregar} />;

  return (
    <>
      <CabecalhoPagina titulo="Empresa" descricao="Dados cadastrais da empresa." />

      <Cartao className="max-w-2xl p-6">
        <form onSubmit={salvar} noValidate className="space-y-4">
          <Campo rotulo="Nome / razão social" value={dados.nome} onChange={(e) => mudar('nome', e.target.value)} erro={erros.nome} />
          <Campo
            rotulo="CNPJ"
            inputMode="numeric"
            value={dados.cnpj}
            onChange={(e) => mudar('cnpj', cnpjMascara(e.target.value))}
            erro={erros.cnpj}
            placeholder="00.000.000/0000-00"
          />
          <Campo
            rotulo="Endereço da sede"
            value={dados.endereco_sede}
            onChange={(e) => mudar('endereco_sede', e.target.value)}
            erro={erros.endereco_sede}
          />
          {mensagem && Object.values(erros).every((v) => !v) && <Alerta tom={mensagem.tom}>{mensagem.texto}</Alerta>}
          <div className="flex justify-end">
            <Botao type="submit" carregando={enviando}>
              Salvar
            </Botao>
          </div>
        </form>
      </Cartao>

      <Cartao className="mt-6 max-w-2xl border-perigo/30 p-6">
        <h2 className="font-titulo font-bold text-perigo-escuro">Desativar empresa</h2>
        <p className="mt-1 text-sm text-texto-suave">
          Todos os usuários da empresa, inclusive você, perdem o acesso. Os registros de ponto continuam guardados.
        </p>
        <Botao variante="perigo" className="mt-4" onClick={() => setDesativando(true)}>
          Desativar empresa
        </Botao>
      </Cartao>

      <Confirmar
        titulo="Desativar a empresa?"
        aberto={desativando}
        aoFechar={() => setDesativando(false)}
        rotuloConfirmar="Desativar a empresa"
        aoConfirmar={async () => {
          await api.del('/empresa');
          // A próxima chamada recebe 401 e o app volta ao login com a mensagem.
          await api.get('/auth/me').catch(() => undefined);
        }}
      >
        <strong className="text-texto">{empresa.dados?.nome}</strong> será desativada. Ninguém da empresa conseguirá
        entrar no web nem bater ponto no app. Só a equipe técnica consegue reativar.
      </Confirmar>
    </>
  );
}
