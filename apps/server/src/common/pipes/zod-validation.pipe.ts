import { Injectable, PipeTransform } from '@nestjs/common';
import { ZodType } from 'zod';
import { HttpError } from '../exceptions/http-error';
import { ValidationError } from '../exceptions/validation-error';

/**
 * Валидация входных данных через Zod.
 *
 * mode='validation' — тело запроса: ошибка валидации с деталями по полям (ValidationError);
 * mode='http' — query-параметры: первый текст ошибки в формате HttpError (совместимость с прежним API).
 */
@Injectable()
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(
    private readonly schema: ZodType<T>,
    private readonly mode: 'validation' | 'http' = 'validation',
  ) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;
    if (this.mode === 'http') {
      throw new HttpError(400, result.error.issues[0].message);
    }
    throw ValidationError.fromZod(result.error);
  }
}

/** Query-параметры: формат ошибок совпадает с прежним API (HttpError без details). */
export class ZodQueryPipe<T> extends ZodValidationPipe<T> {
  constructor(schema: ZodType<T>) {
    super(schema, 'http');
  }
}
