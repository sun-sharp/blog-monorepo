import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';

// 与 CreateBankCardDto / CreateBankDto / UploadBankDto 共用
const CARD_STATUS = [1, 2] as const;

export class PageBankCardDto extends PaginateDto {
  @ApiPropertyOptional({
    description: '账单方式',
  })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  billMethod?: number;

  @ApiPropertyOptional({ description: '卡号（支持模糊匹配，可只传后几位）' })
  @IsOptional()
  @IsString({ message: '卡号必须是字符串' })
  @Transform(emptyToUndefined)
  cardNo?: string;

  @ApiPropertyOptional({ description: '状态：1=在用, 2=已报废', enum: CARD_STATUS })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(CARD_STATUS as unknown as number[], { message: '状态不合法' })
  status?: number;
}
