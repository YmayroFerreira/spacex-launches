import { useEffect, useRef } from 'react';
import styles from './Starfield.module.css';

interface Star {
  x: number;
  y: number;
  depth: number;
  radius: number;
  color: string;
  phase: number;
  twinkleSpeed: number;
}

const DENSITY = 1 / 6500;
const MAX_STARS = 320;
const DRIFT_SPEED = 5;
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
    if (!canvas || !context) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const stars = createStars(Math.min(MAX_STARS, Math.round(window.innerWidth * window.innerHeight * DENSITY)));
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastTime = performance.now();

    function resize() {
      if (!canvas || !context) return;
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
        const y = (((star.y - (scroll * SCROLL_PARALLAX * star.depth) / height) % 1) + 1) % 1;
        context.globalAlpha = (0.25 + 0.75 * star.depth) * twinkle;
        context.fillStyle = `rgb(${star.color})`;
        context.beginPath();
        context.arc(star.x * width, y * height, star.radius, 0, Math.PI * 2);
        context.fill();
      }
    }

    function tick(time: number) {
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
      window.addEventListener('scroll', resize, { passive: true });
    } else {
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', resize);
    };
  }, []);

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: um <canvas> sem tabIndex não recebe foco; a regra o trata como interativo por engano
    <canvas ref={canvasRef} className={styles.starfield} aria-hidden="true" />
  );
}
