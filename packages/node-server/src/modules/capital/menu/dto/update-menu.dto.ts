import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateMenuDto } from './create-menu.dto';

export class UpdateMenuDto extends PartialType(CreateMenuDto) {
  @ApiProperty({ description: '菜单id' })
  @IsMongoId({ message: '菜单id格式不正确' })
  @IsNotEmpty({ message: '菜单id不能为空' })
  readonly menuId: string;
}
