export interface Launch {
  id: string;
  name: string;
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

export interface ApiErrorBody {
  error: string;
  message: string;
}
