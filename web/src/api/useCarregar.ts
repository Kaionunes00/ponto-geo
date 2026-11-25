import { useCallback, useEffect, useState } from 'react';
import { ErroApi } from './cliente';

/**
 * Carrega dados da API e expõe os estados de carregando, erro e dados.
 * `dependencias` recarrega quando muda (ex.: filtros).
 */
export function useCarregar<T>(carregar: () => Promise<T>, dependencias: unknown[]) {
  const [dados, setDados] = useState<T | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  // Recria a função só quando as dependências (filtros) mudam.
  const fn = useCallback(carregar, dependencias);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro(null);
    fn()
      .then((d) => ativo && setDados(d))
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(e instanceof ErroApi ? e.message : 'Não foi possível carregar os dados.');
      })
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [fn, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { dados, carregando, erro, recarregar };
}
