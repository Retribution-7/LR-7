export interface FieldIssue {
  path: string;
  message: string;
}

/**
 * Ошибка HTTP-уровня с кодом статуса и необязательными деталями по полям.
 * Формат ответа сохранён из прежней реализации API.
 */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}
