import { useIsFetching } from '@tanstack/react-query';
import { useDelay } from '../../hooks/useDelay';
import styles from './SlowFetchNotice.module.css';

/** Depois de quanto tempo de espera aparece o aviso de "servidor acordando". */
export const SLOW_FETCH_MS = 6000;

/**
 * Aviso GLOBAL de demora, no molde da aplicação (um só para a página inteira).
 *
 * O backend roda no plano gratuito do Render, que "dorme" após 15 minutos sem acesso;
 * a primeira requisição depois disso leva cerca de 1 minuto. Sem este aviso, a pessoa
 * veria "Carregando…" parado e acharia que o site quebrou. Fica num lugar só: com um
 * aviso por seção, a página inicial repetiria a mesma frase quatro vezes.
 *
 * O useIsFetching do React Query conta as consultas buscando agora. Com zero, o aviso sai da tela.
 */
export function SlowFetchNotice() {
  const fetching = useIsFetching() > 0;
  // Só é montado enquanto há busca: o atraso recomeça a cada nova espera.
  return fetching ? <WhileFetching /> : null;
}

function WhileFetching() {
  const slow = useDelay(SLOW_FETCH_MS);
  if (!slow) return null;

  return (
    <div role="status" className={styles.notice}>
      Está demorando mais que o normal: o servidor estava em repouso e está ligando de novo. Isso pode levar até 1
      minuto.
    </div>
  );
}
