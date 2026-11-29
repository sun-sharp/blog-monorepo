import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional } from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { toOptionalNumber } from 'src/common/validator/trans-form';

export class CreateUricDto {
  @ApiProperty({
    description: '测量时间',
  })
  @IsNotEmpty({ message: '测量时间不能为空' })
  @IsDateFormat()
  measureTime: string;

  @ApiPropertyOptional({ description: '尿酸测量值' })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsNumber({}, { message: '尿酸测量值必须是数字' })
  uricAcid?: number;

  @ApiPropertyOptional({ description: '血糖测量值' })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsNumber({}, { message: '血糖测量值必须是数字' })
  bloodGlucose?: number;

  @ApiProperty({
    description: '测量方式',
    example: '',
  })
  @IsNotEmpty({ message: '测量方式不能为空' })
  measureType: string;

  @ApiPropertyOptional({
    description: '血糖检测时段(1凌晨/2空腹/3早餐后/4午餐前/5午餐后/6晚餐前/7晚餐后/8睡前/101随机)',
  })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsNumber({}, { message: '血糖检测时段必须是数字' })
  bloodSugarPeriod?: number;
}
