import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

// ============ 枚举 ============
export const INCOME_OR_PAY = ['收入', '支出', '不计收支'] as const;
export const INFLOW_OR_OUTFLOW = [1, 2] as const;
export const BILL_TYPE = [1, 2, 3] as const; // 按业务调整
export const BILL_METHOD = [1, 2, 3] as const; // 按业务调整

/** 金额：数字字符串，最多两位小数 */
const MONEY_REGEX = /^-?\d+(\.\d{1,2})?$/;

export class CreateWeChatDto {
  @ApiProperty({ description: '交易时间', example: '2026-11-30 10:00:00' })
  @IsString({ message: '交易时间必须是字符串' })
  @IsNotEmpty({ message: '交易时间不能为空！' })
  @IsDateFormat()
  tradeTime: string;

  @ApiPropertyOptional({ description: '交易类型' })
  @IsOptional()
  @IsString({ message: '交易类型必须是字符串' })
  @MaxLength(50)
  @Transform(emptyToUndefined)
  tradeType?: string;

  @ApiPropertyOptional({ description: '交易对方' })
  @IsOptional()
  @IsString({ message: '交易对方必须是字符串' })
  @MaxLength(100)
  @Transform(emptyToUndefined)
  tradeOtherPerson?: string;

  @ApiPropertyOptional({ description: '交易对方备注' })
  @IsOptional()
  @IsString({ message: '交易对方备注必须是字符串' })
  @MaxLength(500)
  @Transform(emptyToUndefined)
  tradeOtherPersonRemarks?: string;

  @ApiPropertyOptional({ description: '商品' })
  @IsOptional()
  @IsString({ message: '商品必须是字符串' })
  @MaxLength(200)
  @Transform(emptyToUndefined)
  goods?: string;

  @ApiProperty({ description: '收/支', enum: INCOME_OR_PAY })
  @IsIn(INCOME_OR_PAY as unknown as string[], { message: '收/支值不合法' })
  incomeOrPay: string;

  @ApiProperty({ description: '金额（元，字符串）', example: '100.50' })
  @IsString({ message: '金额必须是字符串' })
  @IsNotEmpty({ message: '金额(元)不能为空！' })
  @Matches(MONEY_REGEX, { message: '金额格式必须是数字，最多两位小数' })
  moneyAmount: string; // ⚠️ 从 number 改 string

  @ApiPropertyOptional({ description: '支付方式' })
  @IsOptional()
  @IsString({ message: '支付方式必须是字符串' })
  @MaxLength(50)
  @Transform(emptyToUndefined)
  paymentMethod?: string;

  @ApiPropertyOptional({ description: '当前状态' })
  @IsOptional()
  @IsString({ message: '当前状态必须是字符串' })
  @MaxLength(50)
  @Transform(emptyToUndefined)
  currentStatus?: string;

  @ApiPropertyOptional({ description: '备注' })
  @IsOptional()
  @IsString({ message: '备注必须是字符串' })
  @MaxLength(500)
  @Transform(emptyToUndefined)
  remarks?: string;

  @ApiProperty({ description: '流入/流出', enum: INFLOW_OR_OUTFLOW })
  @Type(() => Number)
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  @IsNotEmpty({ message: '流入/流出不能为空！' })
  inflowOrOutflow: number;

  @ApiPropertyOptional({ description: '账单说明' })
  @IsOptional()
  @IsString({ message: '账单说明必须是字符串' })
  @MaxLength(500)
  @Transform(emptyToUndefined)
  explain?: string; // ⚠️ 改名，原 explain 与 Mongoose 方法冲突

  @ApiPropertyOptional({ description: '使用地点' })
  @IsOptional()
  @IsString({ message: '使用地点必须是字符串' })
  @MaxLength(200)
  @Transform(emptyToUndefined)
  place?: string;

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
}

export class CreateWeChatBatchDto {
  @ApiProperty({ description: '批量导入', type: [CreateWeChatDto] })
  @IsArray({ message: '批量导入的数据必须是数组格式！' })
  @ArrayMinSize(1, { message: '至少导入 1 条数据' })
  @ValidateNested({ each: true })
  @Type(() => CreateWeChatDto)
  batches: CreateWeChatDto[];
}
