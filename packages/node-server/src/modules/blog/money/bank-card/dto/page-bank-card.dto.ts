import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';

// 与 CreateBankCardDto / CreateBankDto / UploadBankDto 共用
const BANK_TYPES = [1, 2, 3, 4, 5] as const;
const CARD_STATUS = [1, 2] as const;

export class PageBankCardDto extends PaginateDto {
  @ApiPropertyOptional({
    description: '银行类型(1-工商 2-农业 3-建设 4-民生 5-招商)',
    enum: BANK_TYPES,
  })
  @IsOptional()
  @Transform(toOptionalNumber) // ?bankType=1 → 1
  @IsIn(BANK_TYPES as unknown as number[], { message: '银行类型不合法' })
  bankType?: number;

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
