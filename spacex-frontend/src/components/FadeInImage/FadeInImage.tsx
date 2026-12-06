import { type ImgHTMLAttributes, type SyntheticEvent, useCallback, useState } from 'react';
import styles from './FadeInImage.module.css';

type LoadState = 'loading' | 'loaded' | 'error';

/**
 * <img> que não "aparece do nada": enquanto baixa, mostra um fundo com brilho passando;
 * quando termina, a foto entra suavemente (fade-in). Aceita as mesmas props de um <img>.
 */
export function FadeInImage({ className, onLoad, onError, alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [state, setState] = useState<LoadState>('loading');

  // Foto que já estava no cache do navegador pode terminar de carregar antes do React
  // ouvir o evento "load". Ao montar, conferimos: se já está completa, já está carregada.
  const checkCached = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth > 0) setState('loaded');
  }, []);

  function handleLoad(event: SyntheticEvent<HTMLImageElement>) {
    setState('loaded');
    onLoad?.(event);
  }

  function handleError(event: SyntheticEvent<HTMLImageElement>) {
    setState('error');
    onError?.(event);
  }

  return (
    <img
      {...props}
      alt={alt}
      ref={checkCached}
      className={`${styles.image} ${className ?? ''}`}
      data-state={state}
      onLoad={handleLoad}
      onError={handleError}
    />
  );
}
