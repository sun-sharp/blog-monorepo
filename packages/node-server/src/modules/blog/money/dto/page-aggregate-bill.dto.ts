import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';

// 与 Create / Page 各 DTO 共用同一份枚举
const INFLOW_OR_OUTFLOW = [1, 2] as const;
const BANK_TYPES = [1, 2, 3, 4, 5] as const;
const BILL_TYPE = [1, 2, 3] as const;
const BILL_METHOD = [1, 2, 3] as const;
const BANK_BILL_TYPE = [1, 2, 3] as const;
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

  @ApiPropertyOptional({ description: '银行类型', enum: BANK_TYPES })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BANK_TYPES as unknown as number[], { message: '银行类型不合法' })
  readonly bankType?: number;

  @ApiPropertyOptional({ description: '账单类型（微信/支付宝）', enum: BILL_TYPE })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BILL_TYPE as unknown as number[], { message: '账单类型不合法' })
  readonly billType?: number;

  @ApiPropertyOptional({ description: '账单方式（微信/支付宝）', enum: BILL_METHOD })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BILL_METHOD as unknown as number[], { message: '账单方式不合法' })
  readonly billMethod?: number;

  @ApiPropertyOptional({ description: '银行账单类型', enum: BANK_BILL_TYPE })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BANK_BILL_TYPE as unknown as number[], {
    message: '银行账单类型不合法',
  })
  readonly bankBillType?: number;
}
