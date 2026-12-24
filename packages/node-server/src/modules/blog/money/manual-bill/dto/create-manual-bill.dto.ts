import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { INCOME_OR_PAY, INFLOW_OR_OUTFLOW } from 'src/common/constant/money';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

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

  @ApiProperty({ description: '交易金额（元）', example: 100.5 })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 }, { message: '交易金额必须是数字，最多两位小数' })
  @Min(0, { message: '交易金额不能为负' })
  @Max(9999999999.99, { message: '交易金额超出范围' })
  @IsNotEmpty({ message: '交易金额(元)不能为空！' })
  moneyAmount: number;

  @ApiProperty({ description: '余额（元）', example: 100.5 })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 }, { message: '余额必须是数字，最多两位小数' })
  @Min(0, { message: '余额不能为负' })
  @Max(9999999999.99, { message: '余额超出范围' })
  @IsNotEmpty({ message: '余额(元)不能为空！' })
  balance: number;

  @ApiProperty({ description: '流入/流出', enum: INFLOW_OR_OUTFLOW })
  @Type(() => Number)
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  @IsNotEmpty({ message: '流入/流出不能为空！' })
  inflowOrOutflow: number;

  @ApiProperty({ description: '账单类型（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单类型必须是整数' })
  @Min(1, { message: '账单类型必须为正整数' })
  billType: number;

  @ApiProperty({ description: '账单方式（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  billMethod: number;

  @ApiPropertyOptional({ description: '说明' })
  @IsOptional()
  @IsString({ message: '说明必须是字符串' })
  @MaxLength(500)
  @Transform(emptyToUndefined)
  billStatement?: string;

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

  @ApiPropertyOptional({ description: '其它费用（元）', example: 20.5 })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 }, { message: '其它费用必须是数字，最多两位小数' })
  @Min(0, { message: '其它费用不能为负' })
  @Max(9999999999.99, { message: '其它费用超出范围' })
  @IsNotEmpty({ message: '其它费用(元)不能为空！' })
  otherCost?: number;
}
