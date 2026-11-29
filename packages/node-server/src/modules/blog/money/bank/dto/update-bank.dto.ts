import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateBankDto } from './create-bank.dto';

// 原始凭证类字段不允许改：交易时间、金额、收支方向、凭证号等
export class UpdateBankDto extends PartialType(
  OmitType(CreateBankDto, [
    'tradeTime', // 交易时间不可改
    'moneyAmount', // 交易金额不可改
    'balance', // 余额不可改
    'incomeOrPay', // 收支方向不可改
    'voucherNo', // 凭证号不可改
    'voucherType', // 凭证类型不可改
  ] as const),
) {
  @ApiProperty({ description: '银行账单id' })
  @IsMongoId({ message: '银行账单id格式不正确' })
  @IsNotEmpty({ message: '银行账单id不能为空' })
  readonly bankId: string;
}
