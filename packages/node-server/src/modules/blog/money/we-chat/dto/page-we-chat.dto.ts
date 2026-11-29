import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';

// 与 CreateWeChatDto / CreateAliPayDto / CreateBankDto 共用
const INFLOW_OR_OUTFLOW = [1, 2] as const;
const BILL_TYPE = [1, 2, 3] as const;
const BILL_METHOD = [1, 2, 3] as const;

export class PageWeChatDto extends PaginateDto {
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
  @Transform(toOptionalNumber)
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  readonly inflowOrOutflow?: number;

  @ApiPropertyOptional({ description: '账单类型', enum: BILL_TYPE })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BILL_TYPE as unknown as number[], { message: '账单类型不合法' })
  readonly billType?: number;

  @ApiPropertyOptional({ description: '账单方式', enum: BILL_METHOD })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BILL_METHOD as unknown as number[], { message: '账单方式不合法' })
  readonly billMethod?: number;
}
