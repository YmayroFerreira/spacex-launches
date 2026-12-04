import { useEffect, useRef } from 'react';
import styles from './Starfield.module.css';

/**
 * Céu estrelado animado, atrás de todas as páginas.
 *
 * Um <canvas> escrito à mão, sem biblioteca: são ~200 pontos, e uma lib de partículas
 * (ex.: tsParticles) pesaria dezenas de kB para fazer o mesmo.
 * - Profundidade: cada estrela tem uma "distância" (depth). As mais próximas são maiores,
 *   mais claras e andam mais rápido, o que dá a sensação de 3D (paralaxe).
 * - Movimento: deriva lenta para a esquerda, cintilar suave e um leve deslocamento ao rolar a página.
 * - Acessibilidade: quem pede menos movimento no sistema vê as estrelas paradas.
 * - Custo: o requestAnimationFrame para sozinho quando a aba fica em segundo plano.
 */

interface Star {
  /** Posição de 0 a 1 (fração da tela): continua válida quando a janela muda de tamanho. */
  x: number;
  y: number;
  /** 0.2 (longe) a 1 (perto). */
  depth: number;
  radius: number;
  color: string;
  /** Fase e velocidade do cintilar, diferentes para cada estrela. */
  phase: number;
  twinkleSpeed: number;
}

/** Estrelas por pixel² da tela (e um teto, para telas enormes). */
const DENSITY = 1 / 6500;
const MAX_STARS = 320;
/** Velocidade da deriva da camada mais próxima, em pixels por segundo. */
const DRIFT_SPEED = 5;
/** Quanto as estrelas sobem ao rolar a página (fração da rolagem, na camada mais próxima). */
const SCROLL_PARALLAX = 0.06;
const COLORS = ['255 255 255', '255 255 255', '200 225 255', '255 225 200'];

function createStars(count: number): Star[] {
  return Array.from({ length: count }, () => {
    const depth = 0.2 + Math.random() * 0.8;
    return {
      x: Math.random(),
      y: Math.random(),
      depth,
      radius: 0.35 + depth * 0.95,
      color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? '255 255 255',
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.6 + Math.random() * 1.6,
    };
  });
}

export function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    // Sem suporte a canvas (ex.: jsdom nos testes): fica só o fundo em CSS.
    if (!canvas || !context) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const stars = createStars(Math.min(MAX_STARS, Math.round(window.innerWidth * window.innerHeight * DENSITY)));
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastTime = performance.now();

    function resize() {
      if (!canvas || !context) return;
      // Telas de alta densidade (retina): desenha com mais pixels para não ficar borrado (no máximo 2x).
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(lastTime);
    }

    function draw(time: number) {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      const scroll = window.scrollY;

      for (const star of stars) {
        const twinkle = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin((time / 1000) * star.twinkleSpeed + star.phase);
        // Rolar a página sobe as estrelas, mais as próximas que as distantes; o "% 1" dá a volta na tela.
        const y = (((star.y - (scroll * SCROLL_PARALLAX * star.depth) / height) % 1) + 1) % 1;
        context.globalAlpha = (0.25 + 0.75 * star.depth) * twinkle;
        context.fillStyle = `rgb(${star.color})`;
        context.beginPath();
        context.arc(star.x * width, y * height, star.radius, 0, Math.PI * 2);
        context.fill();
      }
    }

    function tick(time: number) {
      // Limite de 0,1 s: ao voltar para a aba, as estrelas não dão um "salto".
      const seconds = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;
      for (const star of stars) {
        star.x -= (DRIFT_SPEED * star.depth * seconds) / width;
        if (star.x < 0) star.x += 1;
      }
      draw(time);
      frame = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize);
    if (reduceMotion) {
      // Sem animação contínua, mas a paralaxe da rolagem continua (é o usuário que move).
      window.addEventListener('scroll', resize, { passive: true });
    } else {
      frame = requestAnimationFrame(tick);
    }

    // Limpeza: para a animação e os ouvintes quando o componente sai da tela.
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', resize);
    };
  }, []);

  // Decorativo: aria-hidden para o leitor de tela ignorar.
  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: um <canvas> sem tabIndex não recebe foco; a regra o trata como interativo por engano
    <canvas ref={canvasRef} className={styles.starfield} aria-hidden="true" />
  );
}
