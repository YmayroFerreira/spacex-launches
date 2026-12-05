import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FadeInImage } from './FadeInImage';

describe('FadeInImage', () => {
  it('começa "carregando" e passa a "carregada" quando a foto termina de baixar', () => {
    render(<FadeInImage src="/foto.jpg" alt="Foguete" />);
    const image = screen.getByRole('img', { name: 'Foguete' });

    expect(image).toHaveAttribute('data-state', 'loading');
    fireEvent.load(image);
    expect(image).toHaveAttribute('data-state', 'loaded');
  });

  it('se a foto falhar, para o brilho e repassa o erro para quem usa', () => {
    const onError = vi.fn();
    render(<FadeInImage src="/quebrada.jpg" alt="Foguete" onError={onError} />);
    const image = screen.getByRole('img', { name: 'Foguete' });

    fireEvent.error(image);
    expect(image).toHaveAttribute('data-state', 'error');
    expect(onError).toHaveBeenCalledOnce();
  });
});
