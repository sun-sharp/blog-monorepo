import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty } from 'class-validator';

/** 银行类型枚举 —— 与 CreateBankDto / PageBankDto 共用同一个常量 */
export const BANK_TYPES = [1, 2, 3, 4, 5] as const; // 1-工商 2-农业 3-建设 4-民生 5-招商

export class UploadBankDto {
  // ⚠️ 仅用于 Swagger 文档 —— 运行时文件从 @UploadedFile() 取，body 里没有这个字段
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: '银行账单文件（.csv / .xlsx）',
  })
  file?: any;

  @ApiProperty({
    description: '银行类型(1-工商 2-农业 3-建设 4-民生 5-招商)',
    enum: BANK_TYPES,
    example: 1,
  })
  @Type(() => Number) // multipart 文本 "1" → 1
  @IsIn(BANK_TYPES as unknown as number[], { message: '银行类型不合法' })
  @IsNotEmpty({ message: '银行类型不能为空' })
  billMethod: number;
}
