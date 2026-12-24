import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { INCOME_OR_PAY, INFLOW_OR_OUTFLOW } from 'src/common/constant/money';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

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

  @ApiProperty({ description: '金额（元）', example: 100.5 })
  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 }, { message: '金额必须是数字，最多两位小数' })
  @Min(0, { message: '金额不能为负' })
  @Max(9999999999.99, { message: '金额超出范围' })
  @IsNotEmpty({ message: '金额(元)不能为空！' })
  moneyAmount: number;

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
  billStatement?: string;

  @ApiPropertyOptional({ description: '使用地点' })
  @IsOptional()
  @IsString({ message: '使用地点必须是字符串' })
  @MaxLength(200)
  @Transform(emptyToUndefined)
  place?: string;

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
}

export class CreateWeChatBatchDto {
  @ApiProperty({ description: '批量导入', type: [CreateWeChatDto] })
  @IsArray({ message: '批量导入的数据必须是数组格式！' })
  @ArrayMinSize(1, { message: '至少导入 1 条数据' })
  @ValidateNested({ each: true })
  @Type(() => CreateWeChatDto)
  batches: CreateWeChatDto[];
}
