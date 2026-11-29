import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateAliPayDto } from './create-ali-pay.dto';

export class UpdateAliPayDto extends PartialType(CreateAliPayDto) {
  @ApiProperty({ description: '支付宝账单id' })
  @IsMongoId({ message: '支付宝账单id格式不正确' })
  @IsNotEmpty({ message: '支付宝账单id不能为空' })
  readonly aliPayId: string;
}
