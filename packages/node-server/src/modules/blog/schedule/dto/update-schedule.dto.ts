import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateScheduleDto } from './create-schedule.dto';

export class UpdateScheduleDto extends PartialType(CreateScheduleDto) {
  @ApiProperty({ description: '日程id' })
  @IsMongoId({ message: '日程id格式不正确' })
  @IsNotEmpty({ message: '日程id不能为空' })
  readonly scheduleId: string;
}
