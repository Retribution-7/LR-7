import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { publicPath, removeUploaded } from '../utils/files';

/**
 * Сквозная задача: если обработка запроса с загруженным файлом завершилась ошибкой
 * (валидация, бизнес-правило, БД), «осиротевший» файл удаляется с диска.
 */
@Injectable()
export class UploadCleanupInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      catchError((err: unknown) => {
        const req = context.switchToHttp().getRequest();
        const file = req.file as Express.Multer.File | undefined;
        if (file) void removeUploaded(publicPath(file.filename));
        return throwError(() => err);
      }),
    );
  }
}
