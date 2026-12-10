import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type Eol = 'crlf' | 'lf';

export class WriteFileDto {
  @ApiProperty({ description: '相对仓库根目录的路径' })
  @IsString()
  @MaxLength(1024)
  path: string;

  @ApiProperty({ description: '文件内容（UTF-8 字符串）' })
  @IsString()
  content: string;

  @ApiPropertyOptional({
    enum: ['crlf', 'lf'],
    description:
      '目标行尾风格。不传则：已有文件按原文件探测，新文件用 defaultEol',
  })
  @IsOptional()
  @IsIn(['crlf', 'lf'])
  eol?: Eol;

  @ApiPropertyOptional({
    enum: ['crlf', 'lf'],
    default: 'crlf',
    description: '新文件（无原文件可探测）时的默认行尾',
  })
  @IsOptional()
  @IsIn(['crlf', 'lf'])
  defaultEol?: Eol;

  @ApiPropertyOptional({
    default: false,
    description: '是否保证文件末尾恰好一个换行（防止 diff 抖动）',
  })
  @IsOptional()
  @IsBoolean()
  ensureFinalNewline?: boolean;
}