import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, Min, Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

// 跨字段：startNum ≤ endNum
@ValidatorConstraint({ name: 'isRowRangeValid', async: false })
class IsRowRangeValid implements ValidatorConstraintInterface {
  validate(endNum: number | undefined, args: ValidationArguments) {
    const obj = args.object as any;
    if (obj.startNum == null || endNum == null) return true;
    return obj.startNum <= endNum;
  }
  defaultMessage() {
    return '结束行号不能小于起始行号';
  }
}

export class UploadAliPayDto {
  // ⚠️ 仅用于 Swagger 文档 —— 运行时文件从 @UploadedFile() 取，body 里没有这个字段
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: '支付宝账单文件（支持 .csv / .xlsx）',
  })
  file?: any;

  @ApiPropertyOptional({
    description: '数据起始行号，默认 26（支付宝账单）',
    example: 26,
  })
  @IsOptional()
  @Type(() => Number) // "26" → 26
  @IsInt({ message: '起始行号必须是整数' })
  @Min(1, { message: '起始行号至少为 1' })
  @Transform(emptyToUndefined) // "" → undefined，走默认值
  startNum?: number;

  @ApiPropertyOptional({
    description: '数据结束行号（包含），不传则到末尾',
    example: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '结束行号必须是整数' })
  @Min(1, { message: '结束行号至少为 1' })
  @Transform(emptyToUndefined)
  @Validate(IsRowRangeValid) // 挂在 endNum 上：startNum ≤ endNum
  endNum?: number;
}
