import type { Launch } from './launches.types.js';
import type { Ll2Launch } from './ll2.schemas.js';

/** Converte um lançamento da LL2 para o formato da nossa API. Função pura: fácil de testar. */
export function toLaunch(source: Ll2Launch): Launch {
  return {
    id: source.id,
    name: source.name,
    date: source.net,
    datePrecision: source.net_precision?.name ?? null,
    windowStart: source.window_start ?? null,
    windowEnd: source.window_end ?? null,
    status: {
      id: source.status.id,
      name: source.status.name,
      abbrev: source.status.abbrev,
      description: source.status.description ?? null,
    },
    rocket: source.rocket?.configuration.full_name ?? source.rocket?.configuration.name ?? null,
    mission: source.mission
      ? {
          name: source.mission.name,
          type: source.mission.type ?? null,
          description: source.mission.description ?? null,
          orbit: source.mission.orbit?.name ?? null,
        }
      : null,
    launchPad: source.pad
      ? {
          name: source.pad.name,
          location: source.pad.location?.name ?? null,
        }
      : null,
    imageUrl: source.image?.image_url ?? null,
    thumbnailUrl: source.image?.thumbnail_url ?? null,
    // Autor da foto, para dar o crédito na tela. "" vira null, como no failReason.
    imageCredit: source.image?.credit || null,
    probability: source.probability ?? null,
    webcastLive: source.webcast_live ?? false,
    // A LL2 usa "" quando não há motivo de falha; normalizamos para null.
    failReason: source.failreason || null,
  };
}
