import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

const INFLOW_OR_OUTFLOW = [1, 2] as const;
const BILL_TYPE = [1, 2, 3] as const;
const BILL_METHOD = [1, 2, 3] as const;
const INCOME_OR_PAY = ['收入', '支出', '不计收支'] as const;

/** 金额：数字字符串，最多两位小数 */
const MONEY_REGEX = /^-?\d+(\.\d{1,2})?$/;

export class CreateManualBillDto {
  @ApiProperty({ description: '交易时间', example: '2026-11-30 10:00:00' })
  @IsString({ message: '交易时间必须是字符串' })
  @IsNotEmpty({ message: '交易时间不能为空！' })
  @IsDateFormat()
  tradeTime: string;

  @ApiProperty({ description: '交易对方' })
  @IsString({ message: '交易对方必须是字符串' })
  @IsNotEmpty({ message: '交易对方不能为空！' })
  @MaxLength(100)
  tradeOtherPerson: string;

  @ApiProperty({ description: '交易金额（元，字符串）', example: '100.50' })
  @IsString({ message: '交易金额必须是字符串' })
  @IsNotEmpty({ message: '交易金额不能为空！' })
  @Matches(MONEY_REGEX, { message: '交易金额格式必须是数字，最多两位小数' })
  moneyAmount: string; // ⚠️ 从 number 改 string

  @ApiProperty({ description: '余额（元，字符串）', example: '5000.00' })
  @IsString({ message: '余额必须是字符串' })
  @IsNotEmpty({ message: '余额不能为空！' })
  @Matches(MONEY_REGEX, { message: '余额格式必须是数字，最多两位小数' })
  balance: string; // ⚠️ 从 number 改 string

  @ApiProperty({ description: '流入/流出', enum: INFLOW_OR_OUTFLOW })
  @Type(() => Number)
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  @IsNotEmpty({ message: '流入/流出不能为空！' })
  inflowOrOutflow: number;

  @ApiProperty({ description: '账单类型', enum: BILL_TYPE })
  @Type(() => Number)
  @IsIn(BILL_TYPE as unknown as number[], { message: '账单类型不合法' })
  @IsNotEmpty({ message: '账单类型不能为空！' })
  billType: number;

  @ApiProperty({ description: '账单方式', enum: BILL_METHOD })
  @Type(() => Number)
  @IsIn(BILL_METHOD as unknown as number[], { message: '账单方式不合法' })
  @IsNotEmpty({ message: '账单方式不能为空！' })
  billMethod: number;

  @ApiPropertyOptional({ description: '说明' })
  @IsOptional()
  @IsString({ message: '说明必须是字符串' })
  @MaxLength(500)
  @Transform(emptyToUndefined)
  explain?: string; // ⚠️ 改名，原 explain 与 Mongoose 方法冲突

  @ApiPropertyOptional({ description: '交易场所' })
  @IsOptional()
  @IsString({ message: '交易场所必须是字符串' })
  @MaxLength(200)
  @Transform(emptyToUndefined)
  place?: string;

  @ApiPropertyOptional({ description: '收/支', enum: INCOME_OR_PAY })
  @IsOptional()
  @IsString({ message: '收/支必须是字符串' })
  @IsIn(INCOME_OR_PAY as unknown as string[], { message: '收/支值不合法' })
  @Transform(emptyToUndefined)
  incomeOrPay?: string;

  @ApiPropertyOptional({ description: '交易类型' })
  @IsOptional()
  @IsString({ message: '交易类型必须是字符串' })
  @MaxLength(50)
  @Transform(emptyToUndefined)
  tradeType?: string;

  @ApiPropertyOptional({ description: '其它费用（元，字符串）', example: '0.00' })
  @IsOptional()
  @IsString({ message: '其它费用必须是字符串' })
  @Matches(MONEY_REGEX, { message: '其它费用格式必须是数字，最多两位小数' })
  @Transform(emptyToUndefined)
  otherCost?: string; // ⚠️ 从 number 改 string
}
