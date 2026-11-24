import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { FilesService } from '../files/files.service';

/**
 * Сквозная задача: если обработка запроса с загруженным файлом завершилась ошибкой
 * (валидация, бизнес-правило, БД), «осиротевший» файл удаляется с диска.
 */
@Injectable()
export class UploadCleanupInterceptor implements NestInterceptor {
  constructor(private readonly files: FilesService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      catchError((err: unknown) => {
        const req = context.switchToHttp().getRequest();
        const file = req.file as Express.Multer.File | undefined;
        if (file) void this.files.removeUploaded(this.files.publicPath(file.filename));
        return throwError(() => err);
      }),
    );
  }
}
