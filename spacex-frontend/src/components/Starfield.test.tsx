import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Starfield } from './Starfield';

describe('Starfield', () => {
  it('é só decoração: um canvas escondido do leitor de tela', () => {
    const { container } = render(<Starfield />);
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });

  it('sem suporte a canvas (getContext devolve null), não quebra a página', () => {
    // O setup dos testes já faz getContext devolver null, como um navegador sem canvas.
    const { unmount } = render(<Starfield />);
    expect(() => unmount()).not.toThrow();
  });
});
