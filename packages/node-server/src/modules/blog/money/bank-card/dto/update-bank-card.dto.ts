import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

// 与 CreateBankCardDto / CreateBankDto / PageBankCardDto / UploadBankDto 共用
const VOUCHER_TYPES = [1, 2, 3] as const;
const CARD_STATUS = [1, 2] as const;

const CARD_NO_REGEX = /^\d{13,19}$/;

export class UpdateBankCardDto {
  @ApiProperty({ description: '银行卡片id' })
  @IsMongoId({ message: '银行卡片id格式不正确' })
  @IsNotEmpty({ message: '银行卡片id不能为空' })
  readonly bankCardId: string;

  @ApiPropertyOptional({
    description: '账单方式',
  })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  billMethod?: number;

  @ApiPropertyOptional({
    description: '凭证类型(1存折/2储蓄卡/3信用卡)',
    enum: VOUCHER_TYPES,
  })
  @IsOptional()
  @Type(() => Number)
  @IsIn(VOUCHER_TYPES as unknown as number[], { message: '凭证类型不合法' })
  voucherType?: number;

  @ApiPropertyOptional({
    description: '状态：1=在用, 2=已报废',
    enum: CARD_STATUS,
  })
  @IsOptional()
  @Type(() => Number)
  @IsIn(CARD_STATUS as unknown as number[], { message: '状态不合法' })
  status?: number;

  @ApiPropertyOptional({ description: '说明/备注' })
  @IsOptional()
  @IsString({ message: '备注必须是字符串' })
  @MaxLength(500, { message: '备注最多 500 字' })
  @Transform(emptyToUndefined)
  cardRemark?: string;

  @ApiPropertyOptional({ description: '换卡后的新卡号' })
  @IsOptional()
  @IsString({ message: '新卡号必须是字符串' })
  @Matches(CARD_NO_REGEX, { message: '新卡号必须是 13-19 位数字' })
  @Transform(emptyToUndefined)
  replaceCardNo?: string;

  @ApiPropertyOptional({ description: '本卡由旧卡替换而来' })
  @IsOptional()
  @IsString({ message: '旧卡号必须是字符串' })
  @Matches(CARD_NO_REGEX, { message: '旧卡号必须是 13-19 位数字' })
  @Transform(emptyToUndefined)
  oldCardNo?: string;

  @ApiPropertyOptional({
    description: '换卡/报废时间',
    example: '2026-11-30 10:00:00',
  })
  @IsOptional()
  @IsString({ message: '换卡时间必须是字符串' })
  @IsDateFormat()
  @Transform(emptyToUndefined)
  replaceTime?: string;
}
