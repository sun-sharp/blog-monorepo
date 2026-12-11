import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

// ============ 固定枚举（值域封闭、不会增长的才用 IsIn） ============
export const INCOME_OR_PAY = ['收入', '支出', '不计收支'] as const;
export const INFLOW_OR_OUTFLOW = [1, 2] as const;

/** 金额：仅接受数字字符串，最多两位小数 */
const MONEY_REGEX = /^-?\d+(\.\d{1,2})?$/;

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

  // ============ 账单方式（原 bankType，字典码，动态增长） ============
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

  @ApiProperty({ description: '交易金额（元，字符串）', example: '100.50' })
  @IsString({ message: '交易金额必须是字符串' })
  @IsNotEmpty({ message: '交易金额不能为空！' })
  @Matches(MONEY_REGEX, { message: '交易金额格式必须是数字，最多两位小数' })
  moneyAmount: string;

  @ApiPropertyOptional({ description: '余额（元，字符串）', example: '5000.00' })
  @IsOptional()
  @IsString()
  @Matches(MONEY_REGEX, { message: '余额格式必须是数字，最多两位小数' })
  @Transform(emptyToUndefined)
  balance?: string;

  @ApiPropertyOptional({ description: '其它费用（元，字符串）', example: '0.00' })
  @IsOptional()
  @IsString()
  @Matches(MONEY_REGEX, { message: '其它费用格式必须是数字，最多两位小数' })
  @Transform(emptyToUndefined)
  otherCost?: string;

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
  explain?: string;

  @ApiPropertyOptional({ description: '使用地点' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(emptyToUndefined)
  place?: string;

  // ============ 账单类型（原 bankBillType，字典码，动态增长） ============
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