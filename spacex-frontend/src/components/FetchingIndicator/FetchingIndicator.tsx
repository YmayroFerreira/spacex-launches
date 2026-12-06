import { useIsFetching } from '@tanstack/react-query';
import { useDelay } from '../../hooks/useDelay';
import { Spinner } from '../Spinner/Spinner';
import styles from './FetchingIndicator.module.css';

/** Buscas mais rápidas que isso não mostram a barra (evita um "pisca" a cada clique). */
const SHOW_BAR_AFTER_MS = 300;
/** Depois de quanto tempo de espera aparece o aviso de "servidor acordando". */
export const SLOW_FETCH_MS = 6000;

/**
 * Indicador GLOBAL de busca, no molde da aplicação (um só para a página inteira):
 * - uma barra fina no topo enquanto qualquer busca à API estiver em andamento;
 * - se a espera passar de 6 s, um aviso explicando a demora.
 *
 * O useIsFetching do React Query conta as consultas buscando agora. Com zero, tudo sai da tela.
 */
export function FetchingIndicator() {
  const fetching = useIsFetching() > 0;
  // Só é montado enquanto há busca: os atrasos recomeçam a cada nova espera.
  return fetching ? <WhileFetching /> : null;
}

function WhileFetching() {
  const showBar = useDelay(SHOW_BAR_AFTER_MS);
  const slow = useDelay(SLOW_FETCH_MS);

  return (
    <>
      {/* Decorativa: cada seção já tem o próprio role="status" (esqueleto ou "Carregando…"). */}
      {showBar && (
        <div className={styles.bar} aria-hidden="true">
          <span className={styles.glow} />
        </div>
      )}

      {/*
        O backend roda no plano gratuito do Render, que "dorme" após 15 minutos sem acesso;
        a primeira requisição depois disso leva cerca de 1 minuto. Sem este aviso, a pessoa
        veria o carregamento parado e acharia que o site quebrou. Fica num lugar só: com um
        aviso por seção, a página inicial repetiria a mesma frase quatro vezes.
      */}
      {slow && (
        <div role="status" className={styles.notice}>
          <Spinner size="small" />
          <span>
            Está demorando mais que o normal: o servidor estava em repouso e está ligando de novo. Isso pode levar até 1
            minuto.
          </span>
        </div>
      )}
    </>
  );
}
