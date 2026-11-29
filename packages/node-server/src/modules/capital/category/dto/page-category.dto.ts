import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class PageCategoryDto extends PaginateDto {
  @ApiPropertyOptional({ description: '全局类型分类' })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly type?: string;

  @ApiPropertyOptional({ description: '全局类型名称' })
  @IsOptional()
  @IsString()
  @Transform(emptyToUndefined)
  readonly label?: string;
}
