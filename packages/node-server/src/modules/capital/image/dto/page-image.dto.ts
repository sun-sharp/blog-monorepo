import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class PageImageDto extends PaginateDto {
  @ApiProperty({
    description: '图片名称',
    required: false,
    default: '',
  })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly name?: string;

  @ApiProperty({
    description: '图片的来源',
    required: false,
    default: '',
  })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly source?: string;
}
