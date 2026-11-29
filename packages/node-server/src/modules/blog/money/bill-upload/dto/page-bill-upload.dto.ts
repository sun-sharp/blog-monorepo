import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined, toOptionalNumber } from 'src/common/validator/trans-form';
import { BILL_METHOD, BILL_TYPE, BILL_UPLOAD_TYPE, HANDLE_TYPE } from './create-bill-upload.dto';

export class PageBillUploadDto extends PaginateDto {
  @ApiPropertyOptional({
    description: '账单导入类型',
    enum: BILL_UPLOAD_TYPE,
  })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BILL_UPLOAD_TYPE as unknown as number[], {
    message: '账单导入类型不合法',
  })
  readonly billUploadType?: number;

  @ApiPropertyOptional({
    description: '账单导入方式',
    enum: BILL_METHOD,
  })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BILL_METHOD as unknown as number[], { message: '账单导入方式不合法' })
  readonly billMethod?: number; // ⚠️ 从 string 改成 number

  @ApiPropertyOptional({
    description: '账单类型',
    enum: BILL_TYPE,
  })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsIn(BILL_TYPE as unknown as number[], { message: '账单类型不合法' })
  readonly billType?: number; // ⚠️ 从 string 改成 number

  @ApiPropertyOptional({
    description: '需处理类型',
    enum: HANDLE_TYPE,
  })
  @IsOptional()
  @IsString({ message: '需处理类型必须是字符串' })
  @IsIn(HANDLE_TYPE as unknown as string[], { message: '需处理类型不合法' })
  @Transform(emptyToUndefined)
  readonly handleType?: string;
}
