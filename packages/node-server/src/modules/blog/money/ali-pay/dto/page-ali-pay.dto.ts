import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { INFLOW_OR_OUTFLOW } from 'src/common/constant/money';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';

export class PageAliPayDto extends PaginateDto {
  @ApiPropertyOptional({ description: '交易日期', example: '2026-11-30' })
  @IsOptional()
  @IsString({ message: '交易时间必须是字符串' })
  @IsDateFormat()
  @Transform(emptyToUndefined)
  readonly tradeTime?: string;

  @ApiPropertyOptional({ description: '交易对方' })
  @IsOptional()
  @IsString({ message: '交易对方必须是字符串' })
  @Transform(emptyToUndefined)
  readonly tradeOtherPerson?: string;

  @ApiPropertyOptional({ description: '流入/流出', enum: INFLOW_OR_OUTFLOW })
  @IsOptional()
  @Transform(toOptionalNumber) // ?inflowOrOutflow=1 → 1
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], { message: '流入/流出值不合法' })
  readonly inflowOrOutflow?: number;

  @ApiProperty({ description: '账单类型（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单类型必须是整数' })
  @Min(1, { message: '账单类型必须为正整数' })
  readonly billType?: number;

  @ApiProperty({ description: '账单方式（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  readonly billMethod?: number;
}
