import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty } from 'class-validator';
import { CreateArticleDto } from './create-article.dto';

export class UpdateArticleDto extends PartialType(CreateArticleDto) {
  @ApiProperty({ description: '文章id' })
  @IsMongoId({ message: '文章id格式不正确' })
  @IsNotEmpty({ message: '文章id不能为空' })
  readonly articleId: string;
}
