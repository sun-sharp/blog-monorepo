import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class CreateUserDto {
  @ApiProperty({
    description: '用户名（2-32 位字母、数字、下划线）',
    example: 'zhangsan_01',
  })
  @IsString({ message: '用户名必须是字符串' })
  @IsNotEmpty({ message: '用户名不能为空' })
  @MinLength(2, { message: '用户名至少 2 位' })
  @MaxLength(32, { message: '用户名最多 32 位' })
  @Matches(/^[a-zA-Z][a-zA-Z0-9_]*$/, {
    message: '用户名必须以字母开头，只能包含字母、数字、下划线',
  })
  username: string;

  @ApiProperty({
    description: '密码（6-32 位）',
    example: 'abc123456',
  })
  @IsString({ message: '密码必须是字符串' })
  @IsNotEmpty({ message: '密码不能为空' })
  @MinLength(6, { message: '密码至少 6 位' })
  @MaxLength(32, { message: '密码最多 32 位' })
  password: string;

  @ApiProperty({ description: '昵称' })
  @IsString({ message: '昵称必须是字符串' })
  @IsNotEmpty({ message: '昵称不能为空' })
  @MaxLength(20, { message: '昵称最多 20 字' })
  nickname: string;

  @ApiPropertyOptional({ description: '用户头像 URL' })
  @IsOptional()
  @IsString({ message: '头像必须是字符串' })
  @MaxLength(500, { message: '头像地址过长' })
  @Transform(emptyToUndefined)
  avatar?: string;

  @ApiProperty({ description: '角色标识' })
  @IsString({ message: '角色标识必须是字符串' })
  @IsNotEmpty({ message: '角色标识不能为空' })
  roleCode: string;
}
