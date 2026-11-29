import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined, toBoolean } from 'src/common/validator/trans-form';

export class LitePageArticleDto extends PaginateDto {
  @ApiPropertyOptional({ description: '关键字' })
  @IsOptional()
  @IsString({ message: '关键字必须是字符串' })
  @Transform(emptyToUndefined)
  readonly keywords?: string;

  @ApiPropertyOptional({ description: '文章分类' })
  @IsOptional()
  @Type(() => Number) // "1" → 1
  @IsInt({ message: '文章分类必须是整数' })
  readonly categoryVal?: number;

  @ApiPropertyOptional({ description: '是否私密' })
  @IsOptional()
  @Transform(toBoolean) // "false" → false
  @IsBoolean({ message: '是否私密必须是布尔值' })
  readonly isPrivate?: boolean;
}
