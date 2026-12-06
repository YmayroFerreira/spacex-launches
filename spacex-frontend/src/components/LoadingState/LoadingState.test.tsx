import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LaunchListSkeleton } from '../LaunchListSkeleton/LaunchListSkeleton';
import { QueryStatus } from '../QueryStatus/QueryStatus';
import { LoadingState } from './LoadingState';

describe('LoadingState', () => {
  it('anuncia o carregamento para o leitor de tela', () => {
    render(<LoadingState label="Carregando o próximo lançamento…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando o próximo lançamento…');
  });
});

describe('QueryStatus', () => {
  it('carregando, sem esqueleto: mostra o indicador padrão', () => {
    render(<QueryStatus isPending error={null} onRetry={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
  });

  it('carregando, com esqueleto: usa o esqueleto da seção no lugar do indicador', () => {
    render(<QueryStatus isPending error={null} onRetry={() => {}} loading={<LaunchListSkeleton layout="grid" />} />);
    // O texto do esqueleto é só para leitores de tela (escondido da tela, mas no HTML).
    expect(screen.getByRole('status')).toHaveTextContent('Carregando lançamentos…');
    expect(screen.queryByText('Carregando…')).not.toBeInTheDocument();
  });
});
