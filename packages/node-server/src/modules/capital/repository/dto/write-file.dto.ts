import { IsNotEmpty, IsString } from 'class-validator';

export class WriteFileDto {
  @IsString()
  @IsNotEmpty({ message: '文件路径不能为空' })
  path: string;

  @IsString()
  content: string;
}
