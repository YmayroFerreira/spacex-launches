export class UpstreamError extends Error {
  readonly statusCode: number;
  readonly upstreamStatus: number | undefined;

  constructor(message: string, options: { statusCode?: number; upstreamStatus?: number; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = 'UpstreamError';
    this.statusCode = options.statusCode ?? 502;
    this.upstreamStatus = options.upstreamStatus;
  }
}

export class NotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}
