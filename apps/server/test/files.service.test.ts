/**
 * Тесты FilesService (исправление №3): каталог берётся из DI/ConfigService,
 * загрузка и удаление используют один и тот же каталог.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConfigService } from '@nestjs/config';
import { buildMulterOptions, FilesService, MAX_PHOTO_SIZE } from '../src/common/files/files.service';
import { HttpError } from '../src/common/exceptions/http-error';

const uploadDir = 'C:\\temp\\audit-test-uploads';

test('№3: каталог загрузки берётся из ConfigService (DI), а не при импорте модуля', () => {
  const files = new FilesService(new ConfigService({ uploadDir }));
  assert.equal(files.uploadDir, uploadDir);

  const other = new FilesService(new ConfigService({ uploadDir: 'D:\\other\\uploads' }));
  assert.equal(other.uploadDir, 'D:\\other\\uploads', 'конфигурация читается при создании сервиса');
});

test('№3: multer пишет в каталог сервиса', () => {
  const files = new FilesService(new ConfigService({ uploadDir }));
  const opts = buildMulterOptions(uploadDir);
  assert.equal(opts.limits?.fileSize, MAX_PHOTO_SIZE);

  const storage = opts.storage as { getDestination: (req: unknown, file: unknown, cb: (e: null, d: string) => void) => void };
  storage.getDestination(null, null, (_e, dest) => assert.equal(dest, uploadDir));
});

test('№3: publicPath и removeUploaded согласованы', async () => {
  const files = new FilesService(new ConfigService({ uploadDir }));
  assert.equal(files.publicPath('a.jpg'), '/uploads/a.jpg');
  // несуществующий файл и посторонние пути не приводят к ошибке
  await files.removeUploaded('/uploads/definitely-missing.jpg');
  await files.removeUploaded('/etc/passwd');
  await files.removeUploaded(null);
});

test('№3: fileFilter отклоняет не-изображения прежним сообщением', () => {
  const opts = buildMulterOptions(uploadDir);
  let error: unknown;
  opts.fileFilter?.({} as never, { mimetype: 'application/pdf' } as never, (e) => {
    error = e;
  });
  assert.ok(error instanceof HttpError);
  assert.match((error as HttpError).message, /Допустимы только изображения/);
});
