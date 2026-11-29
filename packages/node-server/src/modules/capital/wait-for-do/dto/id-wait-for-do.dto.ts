import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';

export class IdWaitForDoDto {
  @ApiProperty({
    description: '待办id',
  })
  @IsMongoId({ message: '待办id格式不正确' })
  @IsNotEmpty({ message: '待办id不能为空' })
  readonly waitForDoId: string;
}
