import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateManualBillDto } from './create-manual-bill.dto';

export class UpdateManualBillDto extends PartialType(CreateManualBillDto) {
  @ApiProperty({ description: '手写账单id' })
  @IsMongoId({ message: '手写账单id格式不正确' })
  @IsNotEmpty({ message: '手写账单id不能为空' })
  readonly manualBillId: string;
}
