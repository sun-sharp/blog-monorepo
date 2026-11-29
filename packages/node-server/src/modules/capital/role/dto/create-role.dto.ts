import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { toOptionalArray } from 'src/common/validator/trans-form';

export class CreateRoleDto {
  @ApiProperty({ description: '角色名称' })
  @IsString({ message: '角色名称必须是字符串' })
  @IsNotEmpty({ message: '角色名称不能为空' })
  readonly name: string;

  @ApiProperty({ description: '角色标识' })
  @IsString({ message: '角色标识必须是字符串' })
  @IsNotEmpty({ message: '角色标识不能为空' })
  readonly roleCode: string;

  @ApiProperty({ description: '角色权限类型' })
  @Type(() => Number)
  @IsInt({ message: '角色权限类型必须是整数' })
  @IsNotEmpty({ message: '角色权限类型不能为空' })
  readonly roleType: number;

  @ApiPropertyOptional({ description: '菜单权限', type: [String] })
  @IsOptional()
  @IsArray({ message: '菜单权限必须是数组' })
  @IsString({ each: true, message: '菜单权限的每一项必须是字符串' })
  @Transform(toOptionalArray)
  readonly menuPermission?: string[];

  @ApiPropertyOptional({ description: 'api权限', type: [String] })
  @IsOptional()
  @IsArray({ message: 'api 权限必须是数组' })
  @IsString({ each: true, message: 'api 权限的每一项必须是字符串' })
  @Transform(toOptionalArray)
  readonly apiPermission?: string[];

  @ApiPropertyOptional({ description: '移动端权限', type: [String] })
  @IsOptional()
  @IsArray({ message: '移动端权限必须是数组' })
  @IsString({ each: true, message: '移动端权限的每一项必须是字符串' })
  @Transform(toOptionalArray)
  readonly mobilePermission?: string[];
}
