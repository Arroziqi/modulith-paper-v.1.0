import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { BASE_PATH } from '../../../../../common/constants/cons';
import { User } from '../../../../../common/decorators/user.decorator';
import { ValidationPipe } from '../../../../../common/pipes/validation.pipe';
import { TimeService } from '../../../../../common/utils/time.service';
import { CreateTimeUsecase } from '../../../application/usecase/time/create-time.usecase';
import { GetAllTimeUsecase } from '../../../application/usecase/time/get-all-time.usecase';
import { GetTimeUsecase } from '../../../application/usecase/time/get-time.usecase';
import { UpdateTimeUsecase } from '../../../application/usecase/time/update-time.usecase';
import { DeleteTimeUsecase } from '../../../application/usecase/time/delete-time.usecase';
import {
  CreateTimeDto,
  CreateTimeSchema,
} from '../dto-schema/time/create-time.schema';
import { TimeEntity } from '../../../domain/entities/time.entity';
import {
  UpdateTimeDto,
  UpdateTimeSchema,
} from '../dto-schema/time/update-time.schema';

@Controller(`${BASE_PATH}/time`)
export class TimeController {
  constructor(
    private readonly createTimeUseCase: CreateTimeUsecase,
    private readonly getAllTimeUseCase: GetAllTimeUsecase,
    private readonly getTimeUseCase: GetTimeUsecase,
    private readonly updateTimeUseCase: UpdateTimeUsecase,
    private readonly deleteTimeUseCase: DeleteTimeUsecase,
  ) {}

  private toResponse(entity: TimeEntity | null) {
    if (!entity) {
      return null;
    }
    return {
      ...entity,
      startTime: TimeService.minutesToHHMM(entity.startTime),
      endTime: TimeService.minutesToHHMM(entity.endTime),
    };
  }

  @Post('/create')
  create(
    @Body(new ValidationPipe(CreateTimeSchema))
    req: CreateTimeDto,
    @User() user: TimeEntity,
  ) {
    return this.createTimeUseCase
      .execute({
        startTime: TimeService.hhmmToMinutes(req.startTime),
        endTime: TimeService.hhmmToMinutes(req.endTime),
        createdBy: user.id,
      })
      .then((entity) => this.toResponse(entity));
  }

  @Get('/getAll')
  getAll() {
    return this.getAllTimeUseCase
      .execute()
      .then((items) => (items ? items.map((item) => this.toResponse(item)) : []));
  }

  @Get('/get/:id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.getTimeUseCase
      .execute(id)
      .then((entity) => this.toResponse(entity));
  }

  @Patch('/update')
  update(
    @Body(new ValidationPipe(UpdateTimeSchema))
    req: UpdateTimeDto,
    @User() user: TimeEntity,
  ) {
    return this.updateTimeUseCase
      .execute({
        id: req.id,
        ...(req.startTime && { startTime: TimeService.hhmmToMinutes(req.startTime) }),
        ...(req.endTime && { endTime: TimeService.hhmmToMinutes(req.endTime) }),
        updatedBy: user.id,
      })
      .then((entity) => this.toResponse(entity));
  }

  @Delete('/delete/:id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.deleteTimeUseCase.execute(id);
  }
}
