import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class MenuFindAllDto {
  @ApiPropertyOptional({ description: '菜单的唯一标识' })
  @IsOptional()
  @IsString({ message: '菜单的唯一标识必须是字符串' })
  @Transform(emptyToUndefined)
  readonly name?: string;

  @ApiPropertyOptional({ description: '菜单名称' })
  @IsOptional()
  @IsString({ message: '菜单名称必须是字符串' })
  @Transform(emptyToUndefined)
  readonly title?: string;
}
