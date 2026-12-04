import { z } from 'zod';

/**
 * Formato da resposta da Launch Library 2 (v2.3.0, mode=normal).
 *
 * Só descrevemos os campos que usamos. Campos extras são descartados pelo Zod,
 * e quase tudo é `nullish` (null ou ausente) para tolerar dados incompletos da LL2
 * sem derrubar a página inteira.
 */

export const ll2LaunchSchema = z.object({
  id: z.string(),
  name: z.string(),
  net: z.string(),
  // Quem opera o lançamento. Usado na rota de detalhe para confirmar que é da SpaceX.
  launch_service_provider: z.object({ id: z.number() }).nullish(),
  net_precision: z.object({ name: z.string() }).nullish(),
  window_start: z.string().nullish(),
  window_end: z.string().nullish(),
  status: z.object({
    id: z.number(),
    name: z.string(),
    abbrev: z.string(),
    description: z.string().nullish(),
  }),
  image: z
    .object({
      image_url: z.string().nullish(),
      thumbnail_url: z.string().nullish(),
      credit: z.string().nullish(),
    })
    .nullish(),
  probability: z.number().nullish(),
  failreason: z.string().nullish(),
  webcast_live: z.boolean().nullish(),
  rocket: z
    .object({
      configuration: z.object({
        name: z.string(),
        full_name: z.string().nullish(),
      }),
    })
    .nullish(),
  mission: z
    .object({
      name: z.string(),
      type: z.string().nullish(),
      description: z.string().nullish(),
      orbit: z.object({ name: z.string(), abbrev: z.string().nullish() }).nullish(),
    })
    .nullish(),
  pad: z
    .object({
      name: z.string(),
      location: z.object({ name: z.string() }).nullish(),
    })
    .nullish(),
});

export const ll2LaunchPageSchema = z.object({
  count: z.number().int().nonnegative(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(ll2LaunchSchema),
});

export type Ll2Launch = z.infer<typeof ll2LaunchSchema>;
export type Ll2LaunchPage = z.infer<typeof ll2LaunchPageSchema>;
