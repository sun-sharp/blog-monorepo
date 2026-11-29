import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

// ---------- 跨字段校验：开始日期 ≤ 结束日期 ----------
@ValidatorConstraint({ name: 'isDateRangeValid', async: false })
class IsDateRangeValid implements ValidatorConstraintInterface {
  validate(endDate: string, args: ValidationArguments) {
    const obj = args.object as any;
    if (!obj.startDate || !endDate) return true; // 空值交给 @IsNotEmpty 报
    return new Date(obj.startDate).getTime() <= new Date(endDate).getTime();
  }
  defaultMessage() {
    return '结束日期不能早于开始日期';
  }
}

// ---------- 跨字段校验：同日时开始时间 ≤ 结束时间 ----------
@ValidatorConstraint({ name: 'isTimeRangeValid', async: false })
class IsTimeRangeValid implements ValidatorConstraintInterface {
  validate(endTime: string | undefined, args: ValidationArguments) {
    const obj = args.object as any;
    if (!obj.startTime || !endTime) return true;
    if (obj.startDate !== obj.endDate) return true; // 跨天不比较时间
    return obj.startTime <= endTime; // 'HH:mm(:ss)' 字符串比较即可
  }
  defaultMessage() {
    return '同一天内，结束时间不能早于开始时间';
  }
}

// ---------- 时间格式：HH:mm 或 HH:mm:ss ----------
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export class CreateScheduleDto {
  @ApiProperty({ description: '标题', example: '标题' })
  @IsString({ message: '标题必须是字符串' })
  @IsNotEmpty({ message: '标题不能为空' })
  @MaxLength(100, { message: '标题最多 100 字' })
  title: string;

  @ApiProperty({ description: '内容', example: '内容' })
  @IsString({ message: '内容必须是字符串' })
  @IsNotEmpty({ message: '内容不能为空' })
  @MaxLength(2000, { message: '内容最多 2000 字' })
  content: string;

  @ApiProperty({ description: '开始日期', example: '2026-11-30' })
  @IsString({ message: '开始日期必须是字符串' })
  @IsNotEmpty({ message: '开始日期不能为空' })
  @IsDateFormat()
  startDate: string;

  @ApiProperty({ description: '结束日期', example: '2026-11-30' })
  @IsString({ message: '结束日期必须是字符串' })
  @IsNotEmpty({ message: '结束日期不能为空' })
  @IsDateFormat()
  @Validate(IsDateRangeValid)
  endDate: string;

  @ApiPropertyOptional({ description: '开始时间 HH:mm', example: '09:00' })
  @IsOptional()
  @IsString({ message: '开始时间必须是字符串' })
  @Matches(TIME_REGEX, { message: '开始时间格式必须是 HH:mm 或 HH:mm:ss' })
  @Transform(emptyToUndefined)
  startTime?: string;

  @ApiPropertyOptional({ description: '结束时间 HH:mm', example: '18:00' })
  @IsOptional()
  @IsString({ message: '结束时间必须是字符串' })
  @Matches(TIME_REGEX, { message: '结束时间格式必须是 HH:mm 或 HH:mm:ss' })
  @Transform(emptyToUndefined)
  @Validate(IsTimeRangeValid)
  endTime?: string;
}
