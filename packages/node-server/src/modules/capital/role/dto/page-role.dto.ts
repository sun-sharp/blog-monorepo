import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class PageRoleDto extends PaginateDto {
  @ApiPropertyOptional({ description: '角色名称' })
  @IsOptional()
  @IsString({ message: '角色名称必须是字符串' })
  @Transform(emptyToUndefined)
  readonly name?: string;

  @ApiPropertyOptional({ description: '角色标识' })
  @IsOptional()
  @IsString({ message: '角色标识必须是字符串' })
  @Transform(emptyToUndefined)
  readonly roleCode?: string;
}
