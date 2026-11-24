import { Body, Controller, Delete, Get, Head, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { HttpError } from '../../common/exceptions/http-error';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { ZodQueryPipe, ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  workCreateSchema,
  workQuerySchema,
  workUpdateSchema,
  type CreateWorkDto,
  type UpdateWorkDto,
  type WorkQuery,
} from './dto/work.dto';
import { WorksService } from './works.service';

@Controller('works')
export class WorksController {
  constructor(private readonly works: WorksService) {}

  @Get()
  list(@Query(new ZodQueryPipe(workQuerySchema)) query: WorkQuery) {
    return this.works.list(query);
  }

  @Head(':id')
  async head(@Param('id', ParseIdPipe) id: number): Promise<void> {
    const { exists } = await this.works.exists(id);
    if (!exists) throw new HttpError(404, `Работа с id=${id} не найден(а)`);
  }

  @Get(':id/exists')
  exists(@Param('id', ParseIdPipe) id: number) {
    return this.works.exists(id);
  }

  @Get(':id')
  getOne(@Param('id', ParseIdPipe) id: number) {
    return this.works.getOne(id);
  }

  @Post()
  create(@Body(new ZodValidationPipe(workCreateSchema)) dto: CreateWorkDto) {
    return this.works.create(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIdPipe) id: number, @Body(new ZodValidationPipe(workUpdateSchema)) dto: UpdateWorkDto) {
    return this.works.update(id, dto);
  }

  @Patch(':id')
  patch(@Param('id', ParseIdPipe) id: number, @Body(new ZodValidationPipe(workUpdateSchema)) dto: UpdateWorkDto) {
    return this.works.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.works.remove(id);
  }
}
