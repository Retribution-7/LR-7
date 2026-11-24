import { Body, Controller, Delete, Get, Head, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { HttpError } from '../../common/exceptions/http-error';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { ZodQueryPipe, ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CategoriesService } from './categories.service';
import {
  categoryCreateSchema,
  categoryQuerySchema,
  categoryUpdateSchema,
  type CategoryQuery,
  type CreateCategoryDto,
  type UpdateCategoryDto,
} from './dto/category.dto';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list(@Query(new ZodQueryPipe(categoryQuerySchema)) query: CategoryQuery) {
    return this.categories.list(query);
  }

  @Head(':id')
  async head(@Param('id', ParseIdPipe) id: number): Promise<void> {
    const { exists } = await this.categories.exists(id);
    if (!exists) throw new HttpError(404, `Категория с id=${id} не найден(а)`);
  }

  @Get(':id/exists')
  exists(@Param('id', ParseIdPipe) id: number) {
    return this.categories.exists(id);
  }

  @Get(':id')
  getOne(@Param('id', ParseIdPipe) id: number) {
    return this.categories.getOne(id);
  }

  @Post()
  create(@Body(new ZodValidationPipe(categoryCreateSchema)) dto: CreateCategoryDto) {
    return this.categories.create(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIdPipe) id: number, @Body(new ZodValidationPipe(categoryUpdateSchema)) dto: UpdateCategoryDto) {
    return this.categories.update(id, dto);
  }

  @Patch(':id')
  patch(@Param('id', ParseIdPipe) id: number, @Body(new ZodValidationPipe(categoryUpdateSchema)) dto: UpdateCategoryDto) {
    return this.categories.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.categories.remove(id);
  }
}
