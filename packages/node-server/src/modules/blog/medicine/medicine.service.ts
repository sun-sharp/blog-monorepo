import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Medicine } from 'src/schemas/blog/medicine.schema';
import { MedicationPlan } from 'src/schemas/blog/medication-plan.schema';
import { SaveMedicineDto } from './dto/save-medicine.dto';
import { nowDateFun } from 'src/common/date';
import { IResponse } from '/#/common/common';
import { ApiCode } from 'src/common/enums/api-code.enum';
import { format, addDays } from 'date-fns';
import { useCustomConfig } from 'src/config';

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

@Injectable()
export class MedicineService {
  private readonly logger = new Logger(MedicineService.name);

  constructor(
    @InjectModel(Medicine.name, blogDatabaseName)
    private readonly medicineModel: Model<Medicine>,
    @InjectModel(MedicationPlan.name, blogDatabaseName)
    private readonly planModel: Model<MedicationPlan>,
  ) {}

  public async getMyBox(userId: string): Promise<IResponse> {
    try {
      const boxes = await this.medicineModel.find({ userId, status: 1 }).lean();

      // 查所有生效计划，计算每日消耗量
      const plans = await this.planModel.find({ userId, status: 1 }).lean();
      const dailyUsageMap: Record<string, number> = {};
      plans.forEach((p) => {
        dailyUsageMap[p.medicineId] = (dailyUsageMap[p.medicineId] || 0) + p.dosage;
      });

      const result = boxes.map((box) => {
        const dailyUse = dailyUsageMap[box._id.toString()] || 0;
        let canTakeUntil = '';

        if (dailyUse > 0) {
          const days = Math.floor(box.stock / dailyUse);
          canTakeUntil = format(addDays(new Date(), days), 'MM-dd');
        }

        return {
          ...box,
          canTakeUntil,
          isLowStock: box.stock <= box.stockThreshold,
        };
      });
      this.logger.log(`查询我的药箱成功！`);
      return { code: ApiCode.SUCCESS, result, message: '查询成功' };
    } catch (error) {
      this.logger.error(`查询我的药箱失败! ${JSON.stringify(error)}`);
      return { code: ApiCode.ERROR, message: `${JSON.stringify(error)}` || '查询失败' };
    }
  }

  public async getOne(userId: string, id: string): Promise<IResponse> {
    const medicine = await this.medicineModel.findOne({ _id: id, userId }).lean();
    if (!medicine) throw new BadRequestException('药品不存在');
    this.logger.log(`查询药品成功！`);
    return { code: ApiCode.SUCCESS, result: medicine, message: '查询成功' };
  }

  public async save(userId: string, body: SaveMedicineDto): Promise<IResponse> {
    try {
      const { id, ...data } = body;
      if (id) {
        await this.medicineModel.updateOne({ _id: id, userId }, { ...data, updateTime: nowDateFun() });
      } else {
        await this.medicineModel.create({
          ...data,
          userId,
          status: 1,
          createTime: nowDateFun(),
          updateTime: nowDateFun(),
        });
      }
      this.logger.log(`保存药品信息成功！`);
      return { code: ApiCode.SUCCESS, message: '保存成功' };
    } catch (error) {
      this.logger.error(`保存药品信息失败! ${JSON.stringify(error)}`);
      return { code: ApiCode.ERROR, message: `${JSON.stringify(error)}` || '保存失败' };
    }
  }
}
