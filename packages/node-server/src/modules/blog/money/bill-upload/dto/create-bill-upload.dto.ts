import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';
import { HANDLE_TYPE, INFLOW_OR_OUTFLOW } from 'src/common/constant/money';

export class CreateBillUploadDto {
  @ApiProperty({
    description: '账单导入类型',
    example: 1,
  })
  @Type(() => Number)
  @IsInt({ message: '账单导入类型必须是整数' })
  @Min(1, { message: '账单导入类型必须为正整数' })
  billUploadType: number;

  @ApiProperty({
    description: '需处理类型',
    enum: HANDLE_TYPE,
    example: 'create',
  })
  @IsString({ message: '需处理类型必须是字符串' })
  @IsIn(HANDLE_TYPE as unknown as string[], {
    message: '需处理类型不合法',
  })
  @IsNotEmpty({ message: '需处理类型不能为空' })
  handleType: string;

  @ApiProperty({
    description: '流入/流出',
    enum: INFLOW_OR_OUTFLOW,
    example: 1,
  })
  @Type(() => Number)
  @IsIn(INFLOW_OR_OUTFLOW as unknown as number[], {
    message: '流入/流出值不合法',
  })
  @IsNotEmpty({ message: '流入/流出不能为空' })
  inflowOrOutflow: number;

  @ApiProperty({ description: '账单类型（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单类型必须是整数' })
  @Min(1, { message: '账单类型必须为正整数' })
  billType: number;

  @ApiProperty({ description: '账单方式（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  billMethod: number;

  @ApiProperty({
    description: '代码',
  })
  @IsString({ message: '代码必须是字符串' })
  @IsNotEmpty({ message: '代码不能为空' })
  code: string;
}
