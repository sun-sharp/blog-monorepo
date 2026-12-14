import { Body, Controller, Post, Get, Query, Request, UseGuards, Param, Delete, HttpCode } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { MedicationPlanService } from './medication-plan.service';
import { ApiHttpStatus } from 'src/common/enums/api-code.enum';

@Controller('medication/plan')
@ApiTags('用药计划')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard)
export class MedicationPlanController {
  constructor(private readonly service: MedicationPlanService) {}

  @Post('save')
  @HttpCode(ApiHttpStatus.SUCCESS)
  @ApiOperation({ summary: '新增/编辑用药计划' })
  save(@Request() req: any, @Body() body: any) {
    return this.service.save(req.user._id, body);
  }

  @Get('list-by-medicine')
  @ApiOperation({ summary: '获取某药品的所有计划' })
  getList(@Request() req: any, @Query('medicineId') medicineId: string) {
    return this.service.getList(req.user._id, medicineId);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除用药计划' })
  remove(@Request() req: any, @Param('id') id: string) {
    return this.service.remove(req.user._id, id);
  }
}
