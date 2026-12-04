/**
 * Contrato com o spacex-backend: o formato que a API devolve.
 *
 * Os tipos são declarados aqui, e não importados do backend, de propósito:
 * os dois projetos não compartilham código (o desafio pede que não fiquem
 * arquiteturalmente integrados). O contrato entre eles é a API HTTP.
 */

export interface Launch {
  id: string;
  name: string;
  /** Data/hora prevista, ISO 8601 em UTC. */
  date: string;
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
  /** Autor da foto (ex.: "SpaceX"), exibido como crédito. */
  imageCredit: string | null;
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

/** Formato dos erros da API: { error, message }. */
export interface ApiErrorBody {
  error: string;
  message: string;
}
