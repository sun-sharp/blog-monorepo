import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateWeChatDto } from './create-we-chat.dto';

export class UpdateWeChatDto extends PartialType(
  OmitType(CreateWeChatDto, [
    'tradeTime', // 原始凭证
    'tradeType',
    'tradeOtherPerson',
    'goods',
    'incomeOrPay',
    'moneyAmount',
    'paymentMethod',
    'currentStatus',
    'remarks',
  ] as const),
) {
  @ApiProperty({ description: '微信账单id' })
  @IsMongoId({ message: '微信账单id格式不正确' })
  @IsNotEmpty({ message: '微信账单id不能为空' })
  readonly weChatId: string;
}
