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
  employeeCreateSchema,
  employeeQuerySchema,
  employeeUpdateSchema,
  type CreateEmployeeDto,
  type EmployeeQuery,
  type UpdateEmployeeDto,
} from './dto/employee.dto';
import { EmployeesService } from './employees.service';

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @Get()
  list(@Query(new ZodQueryPipe(employeeQuerySchema)) query: EmployeeQuery) {
    return this.employees.list(query);
  }

  @Head(':id')
  async head(@Param('id', ParseIdPipe) id: number): Promise<void> {
    const { exists } = await this.employees.exists(id);
    if (!exists) throw new HttpError(404, `Сотрудник с id=${id} не найден(а)`);
  }

  @Get(':id/exists')
  exists(@Param('id', ParseIdPipe) id: number) {
    return this.employees.exists(id);
  }

  @Get(':id')
  getOne(@Param('id', ParseIdPipe) id: number) {
    return this.employees.getOne(id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('photo', multerOptions), UploadCleanupInterceptor)
  create(@Body(new ZodValidationPipe(employeeCreateSchema)) dto: CreateEmployeeDto, @UploadedFile() file?: Express.Multer.File) {
    return this.employees.create(dto, file);
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('photo', multerOptions), UploadCleanupInterceptor)
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(employeeUpdateSchema)) dto: UpdateEmployeeDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.employees.update(id, dto, file);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('photo', multerOptions), UploadCleanupInterceptor)
  patch(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(employeeUpdateSchema)) dto: UpdateEmployeeDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.employees.update(id, dto, file);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.employees.remove(id);
  }
}
