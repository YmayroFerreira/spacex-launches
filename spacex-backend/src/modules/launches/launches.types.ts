/**
 * Formato que a NOSSA API entrega ao frontend.
 * É o contrato público: independe do formato da Launch Library 2.
 */

export interface Launch {
  id: string;
  name: string;
  /** Data/hora prevista (ISO 8601, UTC). Na LL2 é o campo "net" (No Earlier Than). */
  date: string;
  /** Quão precisa é a data: "Second", "Minute", "Hour", "Day", "Month"... */
  datePrecision: string | null;
  windowStart: string | null;
  windowEnd: string | null;
  status: {
    id: number;
    name: string;
    abbrev: string;
    description: string | null;
  };
  rocket: string | null;
  mission: {
    name: string;
    type: string | null;
    description: string | null;
    orbit: string | null;
  } | null;
  launchPad: {
    name: string;
    location: string | null;
  } | null;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  /** Autor da foto (ex.: "SpaceX"), para exibir o crédito. */
  imageCredit: string | null;
  /** Probabilidade de condições favoráveis (0–100), quando informada. */
  probability: number | null;
  webcastLive: boolean;
  failReason: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedLaunches {
  data: Launch[];
  pagination: Pagination;
}
