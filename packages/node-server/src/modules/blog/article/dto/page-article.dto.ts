import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';

export class PageArticleDto extends PaginateDto {
  @ApiPropertyOptional({ description: '关键字' })
  @IsOptional()
  @IsString({ message: '关键字必须是字符串' })
  @Transform(emptyToUndefined)
  readonly keywords?: string;

  @ApiPropertyOptional({ description: '文章分类' })
  @IsOptional()
  @Transform(toOptionalNumber) // "" → undefined，"1" → 1
  @IsInt({ message: '文章分类必须是整数' })
  readonly categoryVal?: number;
}
