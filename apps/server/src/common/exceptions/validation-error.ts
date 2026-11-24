import { ZodError } from 'zod';
import type { FieldIssue } from './http-error';

/** Ошибка валидации входных данных (Zod). Формат ответа сохранён из прежней реализации API. */
export class ValidationError extends Error {
  issues: FieldIssue[];

  constructor(issues: FieldIssue[]) {
    super('Ошибка валидации данных');
    this.name = 'ValidationError';
    this.issues = issues;
  }

  static fromZod(error: ZodError): ValidationError {
    return new ValidationError(
      error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    );
  }
}
