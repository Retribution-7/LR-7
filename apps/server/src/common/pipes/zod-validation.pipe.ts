import { Injectable, PipeTransform } from '@nestjs/common';
import { ZodType } from 'zod';
import { HttpError } from '../exceptions/http-error';
import { ValidationError } from '../exceptions/validation-error';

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

export class ZodQueryPipe<T> extends ZodValidationPipe<T> {
  constructor(schema: ZodType<T>) {
    super(schema, 'http');
  }
}
