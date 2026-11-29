import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { IsDateFormat } from 'src/common/validator/is-date-format.validator';

export class CreateWaitForDoDto {
  @ApiProperty({ description: '标题', example: '标题1' })
  @IsString({ message: '标题必须是字符串' })
  @IsNotEmpty({ message: '标题不能为空' })
  @MaxLength(100, { message: '标题最多 100 字' })
  title: string;

  @ApiProperty({ description: '分类', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '分类必须是整数' })
  @IsNotEmpty({ message: '分类不能为空' })
  classify: number;

  @ApiProperty({
    description: '截止时间',
    example: '2023-06-07 22:12:45',
  })
  @IsString({ message: '截止时间必须是字符串' })
  @IsNotEmpty({ message: '截止时间不能为空' })
  @IsDateFormat() // ← 你项目里已有的自定义校验
  deadline: string;

  @ApiProperty({ description: '状态', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '状态必须是整数' })
  @IsNotEmpty({ message: '状态不能为空' })
  state: number;
}
