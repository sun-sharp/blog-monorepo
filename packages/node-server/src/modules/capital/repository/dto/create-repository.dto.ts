import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class CreateRepositoryDto {
  @IsString()
  @IsNotEmpty({ message: '仓库名不能为空' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: '仓库路径不能为空' })
  @Matches(/^\//, { message: 'localPath 必须是绝对路径' })
  localPath: string;

  @IsOptional()
  @IsString()
  remoteUrl?: string;

  @IsOptional()
  @IsString()
  branch?: string;

  @IsOptional()
  @IsString()
  remark?: string;
}
