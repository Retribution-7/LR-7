import crypto from 'crypto';
import fsp from 'fs/promises';
import path from 'path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import multer from 'multer';
import { HttpError } from '../exceptions/http-error';

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

/** Опции multer (каталог берётся из конфигурации). */
export function buildMulterOptions(uploadDir: string): MulterOptions {
  return {
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) =>
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ALLOWED[file.mimetype] ?? ''}`),
    }),
    limits: { fileSize: MAX_PHOTO_SIZE },
    fileFilter: (_req, file, cb) => {
      if (ALLOWED[file.mimetype]) cb(null, true);
      else cb(new HttpError(400, 'Допустимы только изображения JPEG, PNG или WebP'), false);
    },
  };
}

/**
 * Работа с загруженными файлами: единый каталог из конфигурации
 * (тот же, что для multer и статики) для загрузки и удаления.
 */
@Injectable()
export class FilesService {
  readonly uploadDir: string;

  constructor(config: ConfigService) {
    this.uploadDir = config.getOrThrow<string>('uploadDir');
  }

  /** Опции multer для загрузки фотографий: JPEG/PNG/WebP, не более 5 МБ. */
  get multerOptions(): MulterOptions {
    return buildMulterOptions(this.uploadDir);
  }

  /** Публичный путь к загруженному файлу. */
  publicPath(filename: string): string {
    return `/uploads/${filename}`;
  }

  /** Безопасное удаление загруженного файла (ошибки игнорируются). */
  async removeUploaded(photo?: string | null): Promise<void> {
    if (!photo || !photo.startsWith('/uploads/')) return;
    try {
      await fsp.unlink(path.join(this.uploadDir, path.basename(photo)));
    } catch {
      // файл мог быть уже удалён — не критично
    }
  }
}
