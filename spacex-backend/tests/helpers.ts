import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import { NotFoundError } from '../src/lib/errors.js';
import type { Ll2Client } from '../src/modules/launches/ll2.client.js';
import { type Ll2LaunchPage, ll2LaunchPageSchema } from '../src/modules/launches/ll2.schemas.js';

/** Lê um JSON de tests/fixtures (respostas reais da LL2, reduzidas). */
export function loadFixture(name: string): unknown {
  return JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
}

export const upcomingFixture: Ll2LaunchPage = ll2LaunchPageSchema.parse(loadFixture('ll2-upcoming.json'));
export const previousFixture: Ll2LaunchPage = ll2LaunchPageSchema.parse(loadFixture('ll2-previous.json'));

/** Client falso da LL2: nenhum teste acessa a internet nem gasta o limite de 15 req/h. */
export function createFakeClient(pages: { upcoming?: Ll2LaunchPage; previous?: Ll2LaunchPage } = {}): Ll2Client & {
  getUpcoming: ReturnType<typeof vi.fn>;
  getPrevious: ReturnType<typeof vi.fn>;
  getLaunch: ReturnType<typeof vi.fn>;
} {
  return {
    getUpcoming: vi.fn(async () => pages.upcoming ?? upcomingFixture),
    getPrevious: vi.fn(async () => pages.previous ?? previousFixture),
    // Procura o id nas fixtures; se não achar, faz como a LL2: "não encontrado".
    getLaunch: vi.fn(async (id: string) => {
      const found = [...upcomingFixture.results, ...previousFixture.results].find((launch) => launch.id === id);
      if (!found) throw new NotFoundError('Lançamento da SpaceX não encontrado');
      return found;
    }),
  };
}

export function emptyPage(): Ll2LaunchPage {
  return { count: 0, next: null, previous: null, results: [] };
}

/** Primeiro item de uma lista; falha com mensagem clara se ela estiver vazia. */
export function first<T>(items: readonly T[]): T {
  const item = items[0];
  if (item === undefined) throw new Error('Lista vazia: a fixture deveria ter ao menos um item');
  return item;
}
