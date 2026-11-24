import {
  Body,
  Controller,
  Delete,
  Get,
  Head,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '../../common/decorators/roles.decorator';
import { HttpError } from '../../common/exceptions/http-error';
import { UploadCleanupInterceptor } from '../../common/interceptors/upload-cleanup.interceptor';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { ZodQueryPipe, ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { multerOptions } from '../../common/utils/files';
import {
  companyCreateSchema,
  companyQuerySchema,
  companyUpdateSchema,
  type CompanyQuery,
  type CreateCompanyDto,
  type UpdateCompanyDto,
} from './dto/company.dto';
import { CompaniesService } from './companies.service';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get()
  list(@Query(new ZodQueryPipe(companyQuerySchema)) query: CompanyQuery) {
    return this.companies.list(query);
  }

  @Head(':id')
  async head(@Param('id', ParseIdPipe) id: number): Promise<void> {
    const { exists } = await this.companies.exists(id);
    if (!exists) throw new HttpError(404, `Предприятие с id=${id} не найден(а)`);
  }

  @Get(':id/exists')
  exists(@Param('id', ParseIdPipe) id: number) {
    return this.companies.exists(id);
  }

  @Get(':id')
  getOne(@Param('id', ParseIdPipe) id: number) {
    return this.companies.getOne(id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('photo', multerOptions), UploadCleanupInterceptor)
  create(@Body(new ZodValidationPipe(companyCreateSchema)) dto: CreateCompanyDto, @UploadedFile() file?: Express.Multer.File) {
    return this.companies.create(dto, file);
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('photo', multerOptions), UploadCleanupInterceptor)
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(companyUpdateSchema)) dto: UpdateCompanyDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.companies.update(id, dto, file);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('photo', multerOptions), UploadCleanupInterceptor)
  patch(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(companyUpdateSchema)) dto: UpdateCompanyDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.companies.update(id, dto, file);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.companies.remove(id);
  }
}
