import { IsNotEmpty, IsString } from 'class-validator';

export class PushTagDto {
  @IsString()
  @IsNotEmpty({ message: '标签名不能为空' })
  tag: string;
}
