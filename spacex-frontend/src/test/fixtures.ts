import type { Launch, PaginatedLaunches } from '../api/types';

/** Lançamentos de exemplo no formato do spacex-backend (baseados em respostas reais). */

export const nextLaunch: Launch = {
  id: 'next-1',
  name: 'Falcon 9 Block 5 | NROL-132',
  date: '2026-12-04T20:17:56Z',
  datePrecision: 'Second',
  windowStart: '2026-12-04T20:02:00Z',
  windowEnd: '2026-12-04T23:02:00Z',
  status: { id: 1, name: 'Go for Launch', abbrev: 'Go', description: 'Current T-0 confirmed.' },
  rocket: 'Falcon 9 Block 5',
  mission: { name: 'NROL-132', type: 'Government/Top Secret', description: null, orbit: 'Low Earth Orbit' },
  launchPad: { name: 'Space Launch Complex 4E', location: 'Vandenberg SFB, CA, USA' },
  imageUrl: null,
  thumbnailUrl: null,
  imageCredit: null,
  probability: null,
  webcastLive: false,
  failReason: null,
};

export const latestLaunch: Launch = {
  ...nextLaunch,
  id: 'latest-1',
  name: 'Falcon 9 Block 5 | CHORUS',
  date: '2026-12-04T12:55:00Z',
  datePrecision: 'Minute',
  status: { id: 6, name: 'Launch in Flight', abbrev: 'In Flight', description: null },
  mission: { name: 'CHORUS', type: 'Earth Science', description: null, orbit: 'Low Earth Orbit' },
  launchPad: { name: 'Space Launch Complex 40', location: 'Cape Canaveral SFS, FL, USA' },
};

export function page(launches: Launch[], overrides: Partial<PaginatedLaunches['pagination']> = {}): PaginatedLaunches {
  return {
    data: launches,
    pagination: {
      page: 1,
      limit: 10,
      total: launches.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      ...overrides,
    },
  };
}

/** Resposta JSON como o fetch devolveria. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}
