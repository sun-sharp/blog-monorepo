import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

/** 与 CreateBankDto / UploadBankDto 共用同一份枚举 */
export const BANK_TYPES = [1, 2, 3, 4, 5] as const;
export const VOUCHER_TYPES = [1, 2, 3] as const; // 1存折 2储蓄卡 3信用卡
export const CARD_STATUS = [1, 2] as const; // 1在用 2已报废

/** 银行卡号：13-19 位数字（覆盖主流银行卡） */
const CARD_NO_REGEX = /^\d{13,19}$/;

export class CreateBankCardDto {
  @ApiProperty({
    description: '银行类型(1-工商 2-农业 3-建设 4-民生 5-招商)',
    enum: BANK_TYPES,
    example: 1,
  })
  @Type(() => Number)
  @IsIn(BANK_TYPES as unknown as number[], { message: '银行类型不合法' })
  @IsNotEmpty({ message: '银行类型不能为空！' })
  bankType: number;

  @ApiProperty({
    description: '凭证类型(1存折/2储蓄卡/3信用卡)',
    enum: VOUCHER_TYPES,
    example: 2,
  })
  @Type(() => Number)
  @IsIn(VOUCHER_TYPES as unknown as number[], { message: '凭证类型不合法' })
  @IsNotEmpty({ message: '凭证类型不能为空！' })
  voucherType: number;

  @ApiProperty({ description: '本卡号', example: '6228480000000000000' })
  @IsString({ message: '卡号必须是字符串' })
  @IsNotEmpty({ message: '卡号不能为空！' })
  @Matches(CARD_NO_REGEX, { message: '卡号必须是 13-19 位数字' })
  cardNo: string;

  @ApiProperty({
    description: '状态：1=在用, 2=已报废',
    enum: CARD_STATUS,
    example: 1,
  })
  @Type(() => Number)
  @IsIn(CARD_STATUS as unknown as number[], { message: '状态不合法' })
  @IsNotEmpty({ message: '状态不能为空！' })
  status: number;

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
