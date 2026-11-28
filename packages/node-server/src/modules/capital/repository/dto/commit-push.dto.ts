import { IsArray, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CommitPushDto {
  @IsString()
  @IsNotEmpty({ message: '提交信息不能为空' })
  @MaxLength(200, { message: '提交信息不能超过 200 字符' })
  message: string;

  // 指定要提交的文件（相对路径），不传默认全部
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  files?: string[];
}
