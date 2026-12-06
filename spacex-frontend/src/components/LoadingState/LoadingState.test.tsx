import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QueryStatus } from '../QueryStatus/QueryStatus';
import { LoadingState } from './LoadingState';

describe('LoadingState', () => {
  it('anuncia o carregamento para o leitor de tela', () => {
    render(<LoadingState label="Carregando o próximo lançamento…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando o próximo lançamento…');
  });
});

describe('QueryStatus', () => {
  it('carregando: mostra "Carregando…"', () => {
    render(<QueryStatus isPending error={null} onRetry={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
  });
});
