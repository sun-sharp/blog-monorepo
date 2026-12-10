import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
export class SaveMedicineDto {
  @ApiPropertyOptional({ description: '药品ID（编辑时传）' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ description: '药品名称' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: '规格' })
  @IsOptional()
  @IsString()
  spec?: string;

  @ApiPropertyOptional({ description: '图标' })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ description: '实拍图片数组' })
  @IsOptional()
  @IsArray()
  images?: string[];

  @ApiProperty({ description: '当前余量' })
  @Type(() => Number)
  @IsNumber()
  stock: number;

  @ApiProperty({ description: '单位' })
  @IsString()
  unit: string;

  @ApiProperty({ description: '余量阈值' })
  @Type(() => Number)
  @IsNumber()
  stockThreshold: number;

  @ApiPropertyOptional({ description: '所属药箱' })
  @IsOptional()
  @IsString()
  boxType?: string;

  @ApiPropertyOptional({ description: '药品归类' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: '过期时间 yyyy-MM-dd' })
  @IsOptional()
  @IsString()
  expireDate?: string;

  @ApiPropertyOptional({ description: '备注' })
  @IsOptional()
  @IsString()
  remark?: string;
}
