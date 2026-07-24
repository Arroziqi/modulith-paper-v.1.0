import {
  Body,
  Controller,
  ConflictException,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import { BASE_PATH } from '../../../../../common/constants/cons';
import { GetAllUserUsecase } from '../../../application/usecase/user/getAllUser.usecase';
import { UpdateUserUsecase } from '../../../application/usecase/user/updateUser.usecase';
import { DeleteUserUsecase } from 'src/features/users/application/usecase/user/deleteUser.usecase';
import { GetUserUsecase } from '../../../application/usecase/user/getUser.usecase';
import { CreateUserDto } from '../dto/user/createUser.dto';
import { UpdateUserDto } from '../dto/user/updateUser.dto';
import { CreateUserPipe } from '../pipe/user/createUser.pipe';
import { UpdateUserPipe } from '../pipe/user/updateUser.pipe';
import { UserInterceptor } from '../interceptor/user.interceptor';
import { User } from '../../../../../common/decorators/user.decorator';
import { UserEntity } from '../../../domain/entities/user.entity';
import { TokenInterceptor } from '../interceptor/token.interceptor';
import { UserService } from '../../../application/service/user.service';

@Controller(`${BASE_PATH}/user`)
@UseInterceptors(UserInterceptor, TokenInterceptor)
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly getAllUserUseCase: GetAllUserUsecase,
    private readonly getUserUseCase: GetUserUsecase,
    private readonly updateUserUseCase: UpdateUserUsecase,
    private readonly deleteUserUseCase: DeleteUserUsecase,
  ) {}

  @Post('/create')
  async create(@Body(CreateUserPipe) req: CreateUserDto, @User() user: UserEntity) {
    const isDuplicate = await this.userService.checkDuplicateUsername(req.username);
    if (isDuplicate) {
      throw new ConflictException('Username already exists');
    }
    const hashedPassword = await this.userService.hashPassword(req.password);
    return this.userService.create({ ...req, password: hashedPassword, createdBy: user.id });
  }

  @Get('/getAll')
  getAll() {
    return this.getAllUserUseCase.execute();
  }

  @Get('/get/:id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.getUserUseCase.execute(id);
  }

  @Patch('/update')
  update(@Body(UpdateUserPipe) req: UpdateUserDto, @User() user: UserEntity) {
    return this.updateUserUseCase.execute({ ...req, updatedBy: user.id });
  }

  @Delete('/delete/:id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.deleteUserUseCase.execute(id);
  }
}
