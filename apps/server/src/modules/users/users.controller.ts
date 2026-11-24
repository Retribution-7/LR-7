import { Body, Controller, Delete, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { ZodQueryPipe, ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  userListQuerySchema,
  userRoleSchema,
  type UpdateUserRoleDto,
  type UserListQuery,
} from './dto/user.dto';
import { UsersService } from './users.service';

@Controller('users')
@Roles('admin')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@Query(new ZodQueryPipe(userListQuerySchema)) query: UserListQuery) {
    return this.users.list(query);
  }

  @Patch(':id')
  updateRole(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(userRoleSchema)) dto: UpdateUserRoleDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.users.updateRole(id, dto, actor);
  }

  @Delete(':id')
  remove(@Param('id', ParseIdPipe) id: number, @CurrentUser() actor: AuthUser) {
    return this.users.remove(id, actor);
  }
}
