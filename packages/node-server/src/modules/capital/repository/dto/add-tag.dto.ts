import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AddTagDto {
  @IsString()
  @IsNotEmpty({ message: '标签名不能为空' })
  tag: string;

  @IsOptional()
  @IsString()
  message?: string;
}
