import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { INCOME_OR_PAY, INFLOW_OR_OUTFLOW } from 'src/common/constant/money';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class CreateBankDto {
  @ApiProperty({ description: '交易时间', example: '2026-11-30 10:00:00' })
  @IsString()
  @IsNotEmpty({ message: '交易时间不能为空！' })
  @IsDateFormat()
  tradeTime: string;

  @ApiPropertyOptional({ description: '交易类型' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(emptyToUndefined)
  tradeType?: string;

  // ============ 账单方式 ============
  @ApiProperty({ description: '账单方式（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  billMethod: number;

  @ApiPropertyOptional({ description: '凭证类型' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(emptyToUndefined)
  voucherType?: string;

  @ApiPropertyOptional({ description: '凭证号码' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(emptyToUndefined)
  voucherNo?: string;

  @ApiPropertyOptional({ description: '交易对方' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(emptyToUndefined)
  tradeOtherPerson?: string;

  @ApiPropertyOptional({ description: '交易对方账号' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(emptyToUndefined)
  tradeOtherPersonAccount?: string;

  @ApiPropertyOptional({ description: '交易对方备注' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(emptyToUndefined)
  tradeOtherPersonRemarks?: string;

  @ApiProperty({ description: '收/支', enum: INCOME_OR_PAY })
  @IsIn(INCOME_OR_PAY, { message: '收/支值不合法' })
  incomeOrPay: string;

  @ApiProperty({ description: '金额（元）', example: 100.5 })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 }, { message: '金额必须是数字，最多两位小数' })
  @Min(0, { message: '金额不能为负' })
  @Max(9999999999.99, { message: '金额超出范围' })
  @IsNotEmpty({ message: '金额(元)不能为空！' })
  moneyAmount: number;

  @ApiPropertyOptional({ description: '余额（元）', example: 5000.5 })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 }, { message: '余额必须是数字，最多两位小数' })
  @Min(0, { message: '余额不能为负' })
  @Max(9999999999.99, { message: '余额超出范围' })
  @IsNotEmpty({ message: '余额(元)不能为空！' })
  balance?: number;

  @ApiPropertyOptional({ description: '其它费用（元）', example: 20.5 })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 }, { message: '其它费用必须是数字，最多两位小数' })
  @Min(0, { message: '其它费用不能为负' })
  @Max(9999999999.99, { message: '其它费用超出范围' })
  @IsNotEmpty({ message: '其它费用(元)不能为空！' })
  otherCost?: number;

  @ApiProperty({ description: '流入/流出', enum: INFLOW_OR_OUTFLOW })
  @Type(() => Number)
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  inflowOrOutflow: number;

  @ApiPropertyOptional({ description: '账单说明' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(emptyToUndefined)
  billStatement?: string;

  @ApiPropertyOptional({ description: '使用地点' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(emptyToUndefined)
  place?: string;

  // ============ 账单类型 ============
  @ApiProperty({ description: '账单类型（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单类型必须是整数' })
  @Min(1, { message: '账单类型必须为正整数' })
  billType: number;
}

export class CreateBankBatchDto {
  @ApiProperty({ description: '批量导入', type: [CreateBankDto] })
  @IsArray({ message: '批量导入的数据必须是数组格式！' })
  @ArrayMinSize(1, { message: '至少导入 1 条数据' })
  @ValidateNested({ each: true })
  @Type(() => CreateBankDto)
  batches: CreateBankDto[];
}
