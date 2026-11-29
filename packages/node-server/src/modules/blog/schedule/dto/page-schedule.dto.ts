import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class PageScheduleDto extends PaginateDto {
  @ApiPropertyOptional({ description: '关键字' })
  @IsOptional()
  @IsString({ message: '关键字必须是字符串' })
  @Transform(emptyToUndefined)
  readonly keywords?: string;
}
