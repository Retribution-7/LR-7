import crypto from 'crypto';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import multer from 'multer';
import { configuration } from '../../config/configuration';
import { HttpError } from '../exceptions/http-error';

const uploadDir = configuration().uploadDir;

fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/** Ограничения загрузки фотографий: JPEG/PNG/WebP, не более 5 МБ. */
export const multerOptions: MulterOptions = {
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ALLOWED[file.mimetype] ?? ''}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, 'Допустимы только изображения JPEG, PNG или WebP'), false);
  },
};

/** Публичный путь к загруженному файлу. */
export const publicPath = (filename: string): string => `/uploads/${filename}`;

/** Безопасное удаление загруженного файла (ошибки игнорируются). */
export async function removeUploaded(photo?: string | null): Promise<void> {
  if (!photo || !photo.startsWith('/uploads/')) return;
  try {
    await fsp.unlink(path.join(uploadDir, path.basename(photo)));
  } catch {
    // файл мог быть уже удалён — не критично
  }
}
