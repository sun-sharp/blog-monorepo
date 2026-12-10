import { SchemaFactory, Prop, Schema } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ versionKey: false })
export class MedicationPlan extends Document {
  @Prop() userId: string;
  @Prop() medicineId: string;
  @Prop() time: string;         // HH:mm 例如 '21:00'
  @Prop() dosage: number;       // 用量数值 (用于扣库存)
  @Prop() dosageText: string;   // 显示文案 (如：本次1吸)
  @Prop() startDate: string;    // 开始日期 yyyy-MM-dd
  @Prop() endDate: string;      // 结束日期 yyyy-MM-dd
  @Prop() status: number;       // 1 启用 / 0 停用
}
export const MedicationPlanSchema = SchemaFactory.createForClass(MedicationPlan);