import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { emptyToUndefined, toBoolean } from 'src/common/validator/trans-form';

export class CreateMenuDto {
  @ApiProperty({ description: '菜单的唯一标识' })
  @IsString({ message: '菜单的唯一标识必须是字符串' })
  @IsNotEmpty({ message: '菜单的唯一标识不能为空' })
  readonly name: string;

  @ApiProperty({ description: '菜单的名称' })
  @IsString({ message: '菜单名称必须是字符串' })
  @IsNotEmpty({ message: '菜单名称不能为空' })
  readonly title: string;

  @ApiPropertyOptional({ description: '上级菜单的id' })
  @IsOptional()
  @IsString({ message: '上级菜单id必须是字符串' })
  @Transform(emptyToUndefined)
  readonly parentId?: string;

  @ApiProperty({ description: '菜单类型' })
  @Type(() => Number)
  @IsInt({ message: '菜单类型必须是整数' })
  @IsNotEmpty({ message: '菜单类型不能为空' })
  readonly menuType: number;

  @ApiPropertyOptional({ description: '菜单是否隐藏' })
  @IsOptional()
  @IsBoolean({ message: '菜单是否隐藏必须是布尔值' })
  @Transform(toBoolean)
  readonly hidden?: boolean;

  @ApiPropertyOptional({ description: '组件内容或地址' })
  @IsOptional()
  @IsString({ message: '组件内容或地址必须是字符串' })
  @Transform(emptyToUndefined)
  readonly component?: string;

  @ApiPropertyOptional({ description: '菜单的排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '菜单排序必须是整数' })
  @Min(0, { message: '菜单排序不能为负数' })
  readonly sort?: number;

  @ApiPropertyOptional({ description: '菜单的图标' })
  @IsOptional()
  @IsString({ message: '菜单图标必须是字符串' })
  @Transform(emptyToUndefined)
  readonly icon?: string;

  @ApiPropertyOptional({ description: '内嵌iframe地址' })
  @IsOptional()
  @IsString({ message: 'iframe 地址必须是字符串' })
  @Transform(emptyToUndefined)
  readonly iframeSrc?: string;

  @ApiPropertyOptional({ description: '外链跳转地址' })
  @IsOptional()
  @IsString({ message: '外链地址必须是字符串' })
  @Transform(emptyToUndefined)
  readonly externalLink?: string;

  @ApiPropertyOptional({ description: '是否缓存' })
  @IsOptional()
  @IsBoolean({ message: '是否缓存必须是布尔值' })
  @Transform(toBoolean)
  readonly keepAlive?: boolean;

  @ApiPropertyOptional({ description: '菜单配置系统' })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly menuConfigSystem?: string;

  @ApiPropertyOptional({ description: '详情配置系统' })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly detConfigSystem?: string;

  @ApiPropertyOptional({ description: '详情标识' })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly detName?: string;

  @ApiPropertyOptional({ description: '详情位置' })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly detComponent?: string;
}
