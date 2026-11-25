import { useState, type ReactNode } from 'react';
import { ErroApi } from '../api/cliente';
import { Alerta, Botao, Modal } from './ui';

/**
 * Pede confirmação antes de uma ação (desativar etc.). Se a ação falhar, mostra
 * o erro dentro do próprio diálogo; `detalheErro` permite explicar erros específicos.
 */
export function Confirmar({
  titulo,
  aberto,
  aoFechar,
  aoConfirmar,
  rotuloConfirmar = 'Confirmar',
  children,
  detalheErro,
}: {
  titulo: string;
  aberto: boolean;
  aoFechar: () => void;
  aoConfirmar: () => Promise<void>;
  rotuloConfirmar?: string;
  children: ReactNode;
  detalheErro?: (e: ErroApi) => ReactNode;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<ErroApi | null>(null);

  const fechar = () => {
    setErro(null);
    aoFechar();
  };

  async function confirmar() {
    setEnviando(true);
    setErro(null);
    try {
      await aoConfirmar();
      fechar();
    } catch (e) {
      setErro(e instanceof ErroApi ? e : new ErroApi(0, 'ERRO', 'Não foi possível concluir.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={titulo} aberto={aberto} aoFechar={fechar} largura="max-w-md">
      <div className="space-y-4 text-sm">
        <div className="text-texto-suave">{children}</div>
        {erro && <Alerta>{detalheErro?.(erro) ?? erro.message}</Alerta>}
        <div className="flex justify-end gap-2 pt-2">
          <Botao variante="secundario" onClick={fechar}>
            Cancelar
          </Botao>
          {!erro && (
            <Botao variante="perigo" carregando={enviando} onClick={confirmar}>
              {rotuloConfirmar}
            </Botao>
          )}
        </div>
      </div>
    </Modal>
  );
}
