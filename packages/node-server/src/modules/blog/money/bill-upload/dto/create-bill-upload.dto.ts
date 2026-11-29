import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

/** 与现有 bill DTO 共用枚举 —— 放 src/common/constants/bill.constant.ts */
export const BILL_UPLOAD_TYPE = [1, 2, 3] as const; // 按业务调整
export const INFLOW_OR_OUTFLOW = [1, 2] as const; // 1 流入 / 2 流出
export const BILL_TYPE = [1, 2, 3] as const;
export const BILL_METHOD = [1, 2, 3] as const;
export const HANDLE_TYPE = ['create', 'update', 'replace'] as const; // 按业务调整

export class CreateBillUploadDto {
  @ApiProperty({
    description: '账单导入类型',
    enum: BILL_UPLOAD_TYPE,
    example: 1,
  })
  @Type(() => Number) // "1" → 1
  @IsInt({ message: '账单导入类型必须是整数' })
  @IsIn(BILL_UPLOAD_TYPE as unknown as number[], {
    message: '账单导入类型不合法',
  })
  @IsNotEmpty({ message: '账单导入类型不能为空' })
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

  @ApiProperty({
    description: '账单类型',
    enum: BILL_TYPE,
    example: 1,
  })
  @Type(() => Number)
  @IsIn(BILL_TYPE as unknown as number[], { message: '账单类型不合法' })
  @IsNotEmpty({ message: '账单类型不能为空' })
  billType: number;

  @ApiProperty({
    description: '账单方式',
    enum: BILL_METHOD,
    example: 1,
  })
  @Type(() => Number)
  @IsIn(BILL_METHOD as unknown as number[], { message: '账单方式不合法' })
  @IsNotEmpty({ message: '账单方式不能为空' })
  billMethod: number;

  @ApiProperty({
    description: '代码（按业务说明含义）',
    example: 'BATCH20261130001',
  })
  @IsString({ message: '代码必须是字符串' })
  @IsNotEmpty({ message: '代码不能为空' })
  @MaxLength(64, { message: '代码最多 64 字符' })
  @Matches(/^[A-Za-z0-9_-]+$/, {
    message: '代码只能包含字母、数字、下划线、中划线',
  })
  code: string;
}
