import { describe, expect, it } from 'vitest';
import { toLaunch } from '../src/modules/launches/launches.mapper.js';
import type { Ll2Launch } from '../src/modules/launches/ll2.schemas.js';
import { first, upcomingFixture } from './helpers.js';

describe('toLaunch', () => {
  it('converte um lançamento real da LL2 para o formato da API', () => {
    const source = first(upcomingFixture.results);

    expect(toLaunch(source)).toEqual({
      id: source.id,
      name: 'Falcon 9 Block 5 | NROL-132',
      date: '2026-12-04T20:17:56Z',
      datePrecision: 'Second',
      windowStart: '2026-12-04T20:02:00Z',
      windowEnd: '2026-12-04T23:02:00Z',
      status: {
        id: 1,
        name: 'Go for Launch',
        abbrev: 'Go',
        description: 'Current T-0 confirmed by official or reliable sources.',
      },
      rocket: 'Falcon 9 Block 5',
      mission: {
        name: 'NROL-132',
        type: 'Government/Top Secret',
        description: expect.stringContaining('reconnaissance'),
        orbit: 'Low Earth Orbit',
      },
      launchPad: {
        name: 'Space Launch Complex 4E',
        location: 'Vandenberg SFB, CA, USA',
      },
      imageUrl: expect.stringMatching(/^https:\/\/.+\.jpg$/),
      thumbnailUrl: expect.stringMatching(/^https:\/\//),
      imageCredit: 'SpaceX',
      probability: null,
      webcastLive: false,
      failReason: null, // a LL2 manda "" e normalizamos para null
    });
  });

  it('usa null quando a LL2 não informa os dados opcionais', () => {
    const minimal: Ll2Launch = {
      id: 'abc',
      name: 'Starship | Flight X',
      net: '2027-01-01T00:00:00Z',
      status: { id: 2, name: 'To Be Determined', abbrev: 'TBD' },
    };

    expect(toLaunch(minimal)).toMatchObject({
      datePrecision: null,
      windowStart: null,
      rocket: null,
      mission: null,
      launchPad: null,
      imageUrl: null,
      imageCredit: null,
      webcastLive: false,
      failReason: null,
      status: { description: null },
    });
  });
});
