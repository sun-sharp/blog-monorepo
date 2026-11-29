import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class CreateArticlePreviewDto {
  @ApiProperty({
    description: '文章的 markdown 内容',
    example: '# 标题',
  })
  @IsString({ message: 'markdown 内容必须是字符串' })
  @IsNotEmpty({ message: 'markdown 内容不能为空' })
  markdownContent: string;

  @ApiPropertyOptional({
    description: '文章的 css 名称',
    example: 'default',
  })
  @IsOptional()
  @IsString({ message: 'css 名称必须是字符串' })
  @MaxLength(100, { message: 'css 名称过长' })
  @Transform(emptyToUndefined)
  cssName?: string;
}
