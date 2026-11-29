import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { toBoolean, emptyToUndefined } from 'src/common/validator/trans-form';

export class CreateArticleDto {
  @ApiProperty({ description: '文章的标题', example: '文章的标题' })
  @IsString({ message: '文章标题必须是字符串' })
  @IsNotEmpty({ message: '文章的标题不能为空' })
  @MaxLength(100, { message: '文章标题最多 100 字' })
  title: string;

  @ApiPropertyOptional({ description: '文章的简介' })
  @IsOptional()
  @IsString({ message: '文章简介必须是字符串' })
  @MaxLength(500, { message: '文章简介最多 500 字' })
  @Transform(emptyToUndefined)
  brief?: string;

  @ApiProperty({ description: '文章的 markdown 内容' })
  @IsString({ message: 'markdown 内容必须是字符串' })
  @IsNotEmpty({ message: 'markdown 内容不能为空' })
  markdownContent: string;

  @ApiPropertyOptional({ description: '文章的 css 名称' })
  @IsOptional()
  @IsString({ message: 'css 名称必须是字符串' })
  @MaxLength(100, { message: 'css 名称过长' })
  @Transform(emptyToUndefined)
  cssName?: string;

  @ApiProperty({ description: '文章的类型标识', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '文章类型标识必须是整数' })
  @IsNotEmpty({ message: '文章的类型标识不能为空' })
  categoryVal: number;

  @ApiProperty({ description: '是否私密', example: false })
  @IsNotEmpty({ message: '是否私密不能为空' })
  @IsBoolean({ message: '是否私密必须是布尔值' })
  @Transform(toBoolean) // ← 兼容 "true"/"false"/0/1
  isPrivate: boolean;
}
