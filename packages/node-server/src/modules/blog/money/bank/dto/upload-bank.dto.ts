import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class UploadBankDto {
  // ⚠️ 仅用于 Swagger 文档 —— 运行时文件从 @UploadedFile() 取，body 里没有这个字段
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: '银行账单文件（.csv / .xlsx）',
  })
  file?: any;

  @ApiProperty({
    description: '账单方式',
    example: 1,
  })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  billMethod: number;
}
