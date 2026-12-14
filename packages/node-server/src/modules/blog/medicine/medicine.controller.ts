import { Body, Controller, Get, Post, Param, Request, UseGuards, HttpCode } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { MedicineService } from './medicine.service';
import { SaveMedicineDto } from './dto/save-medicine.dto';
import { ApiHttpStatus } from 'src/common/enums/api-code.enum';

@Controller('medication/medicine') // 与前端请求前缀保持一致
@ApiTags('家庭药箱')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard)
export class MedicineController {
  constructor(private readonly service: MedicineService) {}

  @Get('box')
  @ApiOperation({ summary: '获取我的药箱列表' })
  getBox(@Request() req: any) {
    return this.service.getMyBox(req.user._id);
  }

  @Get('one/:id')
  @ApiOperation({ summary: '获取药品详情' })
  getOne(@Request() req: any, @Param('id') id: string) {
    return this.service.getOne(req.user._id, id);
  }

  @Post('save')
  @HttpCode(ApiHttpStatus.SUCCESS)
  @ApiOperation({ summary: '新增/编辑药品' })
  save(@Request() req: any, @Body() body: SaveMedicineDto) {
    return this.service.save(req.user._id, body);
  }
}
