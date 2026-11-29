import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';
import { IdWaitForDoDto } from './id-wait-for-do.dto';

export class UpdateWaitForDoDto extends IdWaitForDoDto {
  @ApiProperty({ description: '标题' })
  @IsString({ message: '标题必须是字符串' })
  @IsNotEmpty({ message: '标题不能为空' })
  @MaxLength(100, { message: '标题最多 100 字' }) // ← 和 Create 对齐
  title: string;

  @ApiProperty({ description: '截止时间' })
  @IsString({ message: '截止时间必须是字符串' })
  @IsNotEmpty({ message: '截止时间不能为空' })
  @IsDateFormat()
  deadline: string;

  @ApiPropertyOptional({ description: '备注' })
  @IsOptional()
  @IsString({ message: '备注必须是字符串' })
  @MaxLength(500, { message: '备注最多 500 字' })
  @Transform(emptyToUndefined)
  remark?: string;
}
