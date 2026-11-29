import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';
import { PaginateDto } from 'src/common/paginate/paginate.dto';
import { emptyToUndefined } from 'src/common/validator/trans-form';

export class PageUserDto extends PaginateDto {
  @ApiPropertyOptional({ description: '昵称' })
  @IsOptional()
  @IsString({ message: '昵称必须是字符串' })
  @Transform(emptyToUndefined)
  readonly nickname?: string;

  @ApiPropertyOptional({ description: '用户名' })
  @IsOptional()
  @IsString({ message: '用户名必须是字符串' })
  @Transform(emptyToUndefined)
  readonly username?: string;
}
