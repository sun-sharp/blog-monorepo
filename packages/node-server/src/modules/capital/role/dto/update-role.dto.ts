import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateRoleDto } from './create-role.dto';

export class UpdateRoleDto extends PartialType(CreateRoleDto) {
  @ApiProperty({ description: '权限id' })
  @IsMongoId({ message: '权限id格式不正确' })
  @IsNotEmpty({ message: '权限id不能为空' })
  readonly roleId: string;
}
