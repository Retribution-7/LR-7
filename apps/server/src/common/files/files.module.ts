import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { buildMulterOptions, FilesService } from './files.service';

/**
 * Глобальный модуль работы с файлами.
 * Опции multer регистрируются через DI (MulterModule) на основе конфигурации,
 * поэтому FileInterceptor('photo') и удаление файлов используют один каталог.
 */
@Global()
@Module({
  imports: [
    MulterModule.registerAsync({
      useFactory: (config: ConfigService) => buildMulterOptions(config.getOrThrow<string>('uploadDir')),
      inject: [ConfigService],
    }),
  ],
  providers: [FilesService],
  exports: [FilesService, MulterModule],
})
export class FilesModule {}
