import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

/** Служебные маршруты приложения. */
@Controller()
export class AppController {
  @Public()
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}
