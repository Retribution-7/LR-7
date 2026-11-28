import { ArgumentsHost, BadRequestException, Catch, ExceptionFilter, HttpException, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { HttpError } from '../exceptions/http-error';
import { ValidationError } from '../exceptions/validation-error';

interface HttpResponse {
  status(code: number): this;
  json(body: unknown): unknown;
}

interface MulterLikeError {
  name: string;
  code: string;
  message: string;
}

const isMulterError = (e: unknown): e is MulterLikeError =>
  typeof e === 'object' &&
  e !== null &&
  (e as { name?: unknown }).name === 'MulterError' &&
  typeof (e as { code?: unknown }).code === 'string';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<HttpResponse>();
    const req = ctx.getRequest<{ method: string; originalUrl: string; headers?: Record<string, string | undefined> }>();

    if (exception instanceof ValidationError) {
      res.status(400).json({ error: 'ValidationError', message: exception.message, details: exception.issues });
      return;
    }

    if (exception instanceof HttpError) {
      res.status(exception.status).json({ error: exception.name, message: exception.message, details: exception.details });
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002': {
          const target = (exception.meta?.target as string[] | string | undefined) ?? [];
          const fields = Array.isArray(target) ? target.join(', ') : String(target);
          res.status(409).json({
            error: 'UniqueConstraint',
            message: `Запись с таким значением уже существует (поле: ${fields})`,
            details: [{ path: fields, message: 'Значение должно быть уникальным' }],
          });
          return;
        }
        case 'P2003':
          res.status(req.method === 'DELETE' ? 409 : 400).json({
            error: 'ForeignKeyConstraint',
            message:
              req.method === 'DELETE'
                ? 'Невозможно удалить запись: существуют связанные записи'
                : 'Указана несуществующая связанная запись (проверьте внешние ключи)',
          });
          return;
        case 'P2025':
          res.status(404).json({ error: 'NotFound', message: 'Запись не найдена' });
          return;
      }
    }

    if (isMulterError(exception)) {
      const message =
        exception.code === 'LIMIT_FILE_SIZE' ? 'Файл слишком большой (максимум 5 МБ)' : `Ошибка загрузки файла: ${exception.message}`;
      res.status(400).json({ error: 'UploadError', message });
      return;
    }

    const isMultipart = String(req.headers?.['content-type'] ?? '')
      .toLowerCase()
      .startsWith('multipart/');
    if (isMultipart && exception instanceof PayloadTooLargeException) {
      res.status(400).json({ error: 'UploadError', message: 'Файл слишком большой (максимум 5 МБ)' });
      return;
    }
    if (isMultipart && exception instanceof BadRequestException) {
      res.status(400).json({ error: 'UploadError', message: `Ошибка загрузки файла: ${exception.message}` });
      return;
    }

    // Nest 12's Express adapter maps body-parser http-errors to HttpException
    // (ExpressAdapter.mapException), preserving the original error in `cause`.
    const root = (exception as { cause?: unknown }).cause ?? exception;

    if ((root as { type?: string })?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'BadRequest', message: 'Некорректный JSON в теле запроса' });
      return;
    }

    if ((root as { type?: string })?.type === 'entity.too.large') {
      res.status(413).json({ error: 'PayloadTooLarge', message: 'Слишком большое тело запроса (максимум 100 КБ)' });
      return;
    }

    if (
      exception instanceof PayloadTooLargeException ||
      (exception instanceof HttpException && exception.getStatus() === 413)
    ) {
      res.status(413).json({ error: 'PayloadTooLarge', message: 'Слишком большое тело запроса (максимум 100 КБ)' });
      return;
    }

    if (exception instanceof HttpException) {
      if (exception instanceof NotFoundException) {
        res.status(404).json({ error: 'NotFound', message: `Маршрут ${req.method} ${req.originalUrl} не найден` });
        return;
      }
      res.status(exception.getStatus()).json({ error: 'HttpError', message: exception.message });
      return;
    }

    console.error(exception);
    res.status(500).json({ error: 'InternalServerError', message: 'Внутренняя ошибка сервера' });
  }
}
