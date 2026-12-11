import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MedicationPlan } from 'src/schemas/blog/medication-plan.schema';
import { IResponse } from '/#/common/common';
import { ApiCode } from 'src/common/enums/api-code.enum';
import { nowDateFun } from 'src/common/date';
import { useCustomConfig } from 'src/config';

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

@Injectable()
export class MedicationPlanService {
  constructor(
    @InjectModel(MedicationPlan.name, blogDatabaseName)
    private readonly planModel: Model<MedicationPlan>,
  ) {}

  public async save(userId: string, body: any): Promise<IResponse> {
    try {
      const { id, medicineId, time, dosage, startDate, endDate } = body;
      const params = {
        userId, medicineId, time, dosage, startDate, endDate, status: 1,
      };

      if (id) {
        await this.planModel.updateOne({ _id: id, userId }, params);
      } else {
        await this.planModel.create(params);
      }
      return { code: ApiCode.SUCCESS, message: '保存成功' };
    } catch (error) {
      return { code: ApiCode.ERROR, message: '保存失败' };
    }
  }

  public async getList(userId: string, medicineId: string): Promise<IResponse> {
    try {
      const list = await this.planModel.find({ userId, medicineId, status: 1 }).lean();
      return { code: ApiCode.SUCCESS, result: list, message: '查询成功' };
    } catch (error) {
      return { code: ApiCode.ERROR, message: '查询失败' };
    }
  }

  public async remove(userId: string, id: string): Promise<IResponse> {
    try {
      await this.planModel.updateOne({ _id: id, userId }, { status: 0 });
      return { code: ApiCode.SUCCESS, message: '删除成功' };
    } catch (error) {
      return { code: ApiCode.ERROR, message: '删除失败' };
    }
  }
}