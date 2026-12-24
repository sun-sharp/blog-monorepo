import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsString, Min } from 'class-validator';
import { HANDLE_TYPE } from 'src/common/constant/money';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
// import { BILL_METHOD, BILL_TYPE, BILL_UPLOAD_TYPE, HANDLE_TYPE } from '';

export class PageBillUploadDto extends PaginateDto {
  @ApiProperty({
    description: '账单导入类型',
    example: 1,
  })
  @Type(() => Number)
  @IsInt({ message: '账单导入类型必须是整数' })
  @Min(1, { message: '账单导入类型必须为正整数' })
  readonly billUploadType?: number;

  @ApiProperty({ description: '账单方式（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单方式必须是整数' })
  @Min(1, { message: '账单方式必须为正整数' })
  readonly billMethod?: number;

  @ApiProperty({ description: '账单类型（字典码）', example: 1 })
  @Type(() => Number)
  @IsInt({ message: '账单类型必须是整数' })
  @Min(1, { message: '账单类型必须为正整数' })
  readonly billType?: number;

  @ApiProperty({
    description: '需处理类型',
    enum: HANDLE_TYPE,
    example: 'create',
  })
  @IsString({ message: '需处理类型必须是字符串' })
  @IsIn(HANDLE_TYPE as unknown as string[], {
    message: '需处理类型不合法',
  })
  readonly handleType?: string;
}
