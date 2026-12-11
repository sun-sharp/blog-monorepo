import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MedicationRecord } from 'src/schemas/blog/medication-record.schema';
import { MedicationPlan } from 'src/schemas/blog/medication-plan.schema';
import { Medicine } from 'src/schemas/blog/medicine.schema';
import { IResponse } from '/#/common/common';
import { ApiCode } from 'src/common/enums/api-code.enum';
import { nowDateFun } from 'src/common/date';
import { format } from 'date-fns';
import { useCustomConfig } from 'src/config';

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

@Injectable()
export class MedicationService {
  constructor(
    @InjectModel(MedicationRecord.name, blogDatabaseName)
    private readonly recordModel: Model<MedicationRecord>,
    @InjectModel(MedicationPlan.name, blogDatabaseName)
    private readonly planModel: Model<MedicationPlan>,
    @InjectModel(Medicine.name, blogDatabaseName)
    private readonly medicineModel: Model<Medicine>,
  ) {}

  /** 获取某天的任务列表 */
  public async getDailyTasks(userId: string, date: string): Promise<IResponse> {
    try {
      // 1. 查当天的所有计划
      const plans = await this.planModel
        .find({
          userId,
          status: 1,
          startDate: { $lte: date },
          endDate: { $gte: date },
        })
        .lean();

      // 2. 懒生成当天的记录 (upsert)
      if (plans.length > 0) {
        await Promise.all(
          plans.map((p) =>
            this.recordModel.updateOne(
              { userId, planId: p._id.toString(), date },
              {
                $setOnInsert: {
                  userId,
                  planId: p._id.toString(),
                  medicineId: p.medicineId,
                  date,
                  time: p.time,
                  dosage: p.dosage,
                  status: 0,
                  createTime: nowDateFun(),
                },
              },
              { upsert: true },
            ),
          ),
        );
      }

      // 3. 查当天的记录并关联药品信息
      const records = await this.recordModel.find({ userId, date }).lean();
      const medIds = [...new Set(records.map((r) => r.medicineId))];
      const meds = await this.medicineModel.find({ _id: { $in: medIds } }).lean();
      const medMap = new Map(meds.map((m) => [m._id.toString(), m]));

      // 4. 按时间分组组装数据
      const groupMap: Record<string, any> = {};
      records.forEach((r) => {
        const med = medMap.get(r.medicineId);
        if (!groupMap[r.time]) {
          groupMap[r.time] = { time: r.time, items: [] };
        }
        groupMap[r.time].items.push({
          recordId: r._id,
          medicineId: r.medicineId,
          name: med?.name || '未知药品',
          icon: med?.icon || '',
          dosage: r.dosage,
          dosageText: `本次${r.dosage}${med?.unit || '单位'}`,
          status: r.status,
          takenTime: r.takenTime || '',
        });
      });

      const result = Object.values(groupMap).sort((a: any, b: any) => a.time.localeCompare(b.time));

      return { code: ApiCode.SUCCESS, result, message: '查询成功' };
    } catch (error) {
      return { code: ApiCode.ERROR, message: `${error}` || '查询失败' };
    }
  }

  /** 单条打卡 */
  public async checkOne(userId: string, recordId: string): Promise<IResponse> {
    try {
      const record = await this.recordModel.findOne({ _id: recordId, userId, status: 0 });
      if (!record) throw new Error('记录不存在或已打卡');

      record.status = 1;
      record.takenTime = format(new Date(), 'HH:mm');
      await record.save();

      // 扣减库存（防负数）
      const box = await this.medicineModel.findById(record.medicineId);
      if (box) {
        const newStock = Math.max(0, box.stock - record.dosage);
        await this.medicineModel.updateOne({ _id: box._id }, { $set: { stock: newStock } });
      }

      return { code: ApiCode.SUCCESS, message: '打卡成功' };
    } catch (error) {
      return { code: ApiCode.ERROR, message: `${error}` || '打卡失败' };
    }
  }

  /** 一键打卡 */
  public async checkAll(userId: string, date: string, time: string): Promise<IResponse> {
    try {
      const records = await this.recordModel.find({ userId, date, time, status: 0 });
      if (records.length === 0) throw new Error('没有需要打卡的记录');

      const nowTime = format(new Date(), 'HH:mm');

      await Promise.all(
        records.map(async (r) => {
          r.status = 1;
          r.takenTime = nowTime;
          await r.save();

          const box = await this.medicineModel.findById(r.medicineId);
          if (box) {
            const newStock = Math.max(0, box.stock - r.dosage);
            await this.medicineModel.updateOne({ _id: box._id }, { $set: { stock: newStock } });
          }
        }),
      );

      return { code: ApiCode.SUCCESS, message: `成功打卡 ${records.length} 条` };
    } catch (error) {
      return { code: ApiCode.ERROR, message: `${error}` || '一键打卡失败' };
    }
  }

/** 获取某药品的打卡日历统计 */
public async getCalendar(userId: string, medicineId: string, month: string): Promise<IResponse> {
  try {
    // month 格式: '2026-12'
    const records = await this.recordModel.find({
      userId,
      medicineId,
      date: { $regex: `^${month}` },
    }).lean();

    // 按日期分组，计算每天的状态
    // 0 漏服 (没有记录或都没打卡) / 1 已打完 (全都打卡) / 2 未打全 (部分打卡)
    const calendarData: Record<string, number> = {};
    
    records.forEach(r => {
      if (r.status === 1) {
        calendarData[r.date] = calendarData[r.date] === 2 ? 2 : 1;
      } else {
        calendarData[r.date] = 2;
      }
    });

    // 转换数组返回
    const result = Object.keys(calendarData).map(date => ({
      date,
      status: calendarData[date]
    }));

    return { code: ApiCode.SUCCESS, result, message: '查询成功' };
  } catch (error) {
    return { code: ApiCode.ERROR, message: '查询失败' };
  }
}
}
