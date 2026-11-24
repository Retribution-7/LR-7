import { Injectable, PipeTransform } from '@nestjs/common';
import { HttpError } from '../exceptions/http-error';

/** Параметр :id в пути — положительное целое число (текст ошибки сохранён из прежнего API). */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 2_147_483_647) {
      throw new HttpError(400, 'Некорректный id: ожидается положительное целое число');
    }
    return Number(value);
  }
}
