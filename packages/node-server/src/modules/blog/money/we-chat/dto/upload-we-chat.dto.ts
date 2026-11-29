import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, Min, Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { emptyToUndefined } from 'src/common/validator/trans-form';

// 跨字段：startNum ≤ endNum
@ValidatorConstraint({ name: 'isRowRangeValid', async: false })
class IsRowRangeValid implements ValidatorConstraintInterface {
  validate(endNum: number | undefined, args: ValidationArguments) {
    const obj = args.object as { startNum?: number };
    if (obj.startNum == null || endNum == null) return true;
    return obj.startNum <= endNum;
  }
  defaultMessage() {
    return '结束行号不能小于起始行号';
  }
}

// 跨字段：size 与 endNum 互斥
@ValidatorConstraint({ name: 'isSizeEndNumExclusive', async: false })
class IsSizeEndNumExclusive implements ValidatorConstraintInterface {
  validate(endNum: number | undefined, args: ValidationArguments) {
    const obj = args.object as { size?: number };
    if (endNum == null || obj.size == null) return true;
    return false; // 两个都传 → 报错
  }
  defaultMessage() {
    return 'size 与 endNum 不能同时传，二选一即可';
  }
}

export class UploadWeChatDto {
  // ⚠️ 仅用于 Swagger 文档 —— 运行时文件从 @UploadedFile() 取，body 里没有这个字段
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: '微信账单文件（.csv / .xlsx）',
  })
  file?: any;

  @ApiPropertyOptional({ description: '只取前 N 条数据（与 endNum 互斥）', example: 50 })
  @IsOptional()
  @Type(() => Number) // "50" → 50
  @IsInt({ message: 'size 必须是整数' })
  @Min(1, { message: 'size 至少为 1' })
  @Transform(emptyToUndefined)
  size?: number;

  @ApiPropertyOptional({ description: '数据起始行号，默认 19（微信账单）', example: 19 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '起始行号必须是整数' })
  @Min(1, { message: '起始行号至少为 1' })
  @Transform(emptyToUndefined)
  startNum?: number;

  @ApiPropertyOptional({ description: '数据结束行号（包含），不传则到末尾', example: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '结束行号必须是整数' })
  @Min(1, { message: '结束行号至少为 1' })
  @Transform(emptyToUndefined)
  @Validate(IsRowRangeValid) // startNum ≤ endNum
  @Validate(IsSizeEndNumExclusive) // size 与 endNum 互斥
  endNum?: number;
}
