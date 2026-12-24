import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min, Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { INFLOW_OR_OUTFLOW } from 'src/common/constant/money';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';

// 与 Create / Page 各 DTO 共用同一份枚举
const SOURCE = ['bank', 'aliPay', 'weChat', 'manual'] as const;

// startTime ≤ endTime
@ValidatorConstraint({ name: 'isTimeRangeValid', async: false })
class IsTimeRangeValid implements ValidatorConstraintInterface {
  validate(endTime: string | undefined, args: ValidationArguments) {
    const obj = args.object as { startTime?: string };
    if (!obj.startTime || !endTime) return true;
    return new Date(obj.startTime).getTime() <= new Date(endTime).getTime();
  }
  defaultMessage() {
    return '结束时间不能早于开始时间';
  }
}

export class PageAggregateBillDto extends PaginateDto {
  @ApiPropertyOptional({ description: '交易对方/说明搜索关键词' })
  @IsOptional()
  @IsString({ message: '关键词必须是字符串' })
  @Transform(emptyToUndefined)
  readonly tradeOtherPerson?: string;

  @ApiPropertyOptional({ description: '流入/流出', enum: INFLOW_OR_OUTFLOW })
  @IsOptional()
  @Transform(toOptionalNumber) // "1" → 1
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  readonly inflowOrOutflow?: number;

  @ApiPropertyOptional({
    description: '账单来源: bank/aliPay/weChat/manual',
    enum: SOURCE,
  })
  @IsOptional()
  @IsString({ message: '账单来源必须是字符串' })
  @IsIn(SOURCE as unknown as string[], {
    message: '账单来源必须是 bank/aliPay/weChat/manual',
  })
  readonly source?: string;

  @ApiPropertyOptional({ description: '开始时间', example: '2026-11-01' })
  @IsOptional()
  @IsString({ message: '开始时间必须是字符串' })
  @IsDateFormat()
  @Transform(emptyToUndefined)
  readonly startTime?: string;

  @ApiPropertyOptional({ description: '结束时间', example: '2026-11-30' })
  @IsOptional()
  @IsString({ message: '结束时间必须是字符串' })
  @IsDateFormat()
  @Transform(emptyToUndefined)
  @Validate(IsTimeRangeValid) // 挂在 endTime 上
  readonly endTime?: string;

  @ApiPropertyOptional({ description: '账单类型（可不传）' })
  @IsOptional()
  @Transform(toOptionalNumber) // "1" → 1；"" / null / undefined → undefined
  @IsInt({ message: '账单类型必须是整数' })
  @Min(1, { message: '账单类型必须为正整数' })
  readonly billType?: number;

  @ApiPropertyOptional({ description: '账单方式（可不传）' })
  @IsOptional()
  @Transform(toOptionalNumber) // "1" → 1；"" / null / undefined → undefined
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  readonly billMethod?: number;
}
