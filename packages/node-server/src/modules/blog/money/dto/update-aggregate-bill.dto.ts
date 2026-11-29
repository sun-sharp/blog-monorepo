import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsMongoId, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

const SOURCE = ['bank', 'aliPay', 'weChat', 'manual'] as const;
const INFLOW_OR_OUTFLOW = [1, 2] as const;
const BANK_BILL_TYPE = [1, 2, 3] as const;
const BILL_TYPE = [1, 2, 3] as const;
const BILL_METHOD = [1, 2, 3] as const;
const MONEY_REGEX = /^-?\d+(\.\d{1,2})?$/;

export class UpdateAggregateBillDto {
  @ApiProperty({ description: '账单来源: bank/aliPay/weChat/manual', enum: SOURCE })
  @IsString({ message: '账单来源必须是字符串' })
  @IsNotEmpty({ message: '账单来源不能为空' })
  @IsIn(SOURCE as unknown as string[], {
    message: '账单来源必须是 bank/aliPay/weChat/manual',
  })
  readonly source: string;

  @ApiProperty({ description: '账单id' })
  @IsMongoId({ message: '账单id格式不正确' })
  @IsNotEmpty({ message: '账单id不能为空' })
  readonly billId: string;

  @ApiPropertyOptional({ description: '交易对方备注' })
  @IsOptional()
  @IsString({ message: '交易对方备注必须是字符串' })
  @MaxLength(500, { message: '交易对方备注最多 500 字' })
  @Transform(emptyToUndefined)
  tradeOtherPersonRemarks?: string;

  @ApiPropertyOptional({ description: '流入/流出', enum: INFLOW_OR_OUTFLOW })
  @IsOptional()
  @Type(() => Number)
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  inflowOrOutflow?: number;

  @ApiPropertyOptional({ description: '账单说明' })
  @IsOptional()
  @IsString({ message: '账单说明必须是字符串' })
  @MaxLength(500, { message: '账单说明最多 500 字' })
  @Transform(emptyToUndefined)
  explain?: string; // ⚠️ 改名，原 explain 与 Mongoose 方法冲突

  @ApiPropertyOptional({ description: '使用地点' })
  @IsOptional()
  @IsString({ message: '使用地点必须是字符串' })
  @MaxLength(200, { message: '使用地点最多 200 字' })
  @Transform(emptyToUndefined)
  place?: string;

  @ApiPropertyOptional({
    description: '其它费用（银行）',
    example: '0.00',
  })
  @IsOptional()
  @IsString({ message: '其它费用必须是字符串' })
  @Matches(MONEY_REGEX, { message: '其它费用格式必须是数字，最多两位小数' })
  @Transform(emptyToUndefined)
  otherCost?: string; // ⚠️ 从 number 改成 string，对齐 CreateBankDto

  @ApiPropertyOptional({ description: '银行账单类型（银行）', enum: BANK_BILL_TYPE })
  @IsOptional()
  @Type(() => Number)
  @IsIn(BANK_BILL_TYPE as unknown as number[], {
    message: '银行账单类型不合法',
  })
  bankBillType?: number;

  @ApiPropertyOptional({ description: '账单类型（微信/支付宝）', enum: BILL_TYPE })
  @IsOptional()
  @Type(() => Number)
  @IsIn(BILL_TYPE as unknown as number[], { message: '账单类型不合法' })
  billType?: number;

  @ApiPropertyOptional({ description: '账单方式（微信/支付宝）', enum: BILL_METHOD })
  @IsOptional()
  @Type(() => Number)
  @IsIn(BILL_METHOD as unknown as number[], { message: '账单方式不合法' })
  billMethod?: number;
}
