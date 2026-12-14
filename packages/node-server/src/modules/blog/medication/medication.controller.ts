import { Body, Controller, Get, HttpCode, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { MedicationService } from './medication.service';
import { ApiHttpStatus } from 'src/common/enums/api-code.enum';

@Controller('medication/record') // 与前端请求前缀保持一致
@ApiTags('用药打卡')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard)
export class MedicationController {
  constructor(private readonly service: MedicationService) {}

  @Get('daily')
  @ApiOperation({ summary: '获取某天的打卡任务' })
  getDaily(@Request() req: any, @Query('date') date: string) {
    return this.service.getDailyTasks(req.user._id, date);
  }

  @Post('check')
  @HttpCode(ApiHttpStatus.SUCCESS)
  @ApiOperation({ summary: '单条打卡' })
  check(@Request() req: any, @Body('recordId') recordId: string) {
    return this.service.checkOne(req.user._id, recordId);
  }

  @Post('check_all')
  @HttpCode(ApiHttpStatus.SUCCESS)
  @ApiOperation({ summary: '一键打卡' })
  checkAll(@Request() req: any, @Body() body: { date: string; time: string }) {
    return this.service.checkAll(req.user._id, body.date, body.time);
  }

  @Get('calendar')
  @ApiOperation({ summary: '获取某药品打卡日历' })
  getCalendar(@Request() req: any, @Query('medicineId') medicineId: string, @Query('month') month: string) {
    return this.service.getCalendar(req.user._id, medicineId, month);
  }
}
