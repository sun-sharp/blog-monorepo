import { SchemaFactory, Prop, Schema } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ versionKey: false })
export class MedicationRecord extends Document {
  @Prop() userId: string;
  @Prop() planId: string;
  @Prop() medicineId: string;
  @Prop() date: string;         // 任务所属日期 yyyy-MM-dd
  @Prop() time: string;         // 任务时间 HH:mm
  @Prop() dosage: number;       // 实际用量
  @Prop() status: number;       // 0 未打卡 / 1 已打卡
  @Prop() takenTime: string;    // 实际打卡时间 (如：08:32)
  @Prop() createTime: string;
}
export const MedicationRecordSchema = SchemaFactory.createForClass(MedicationRecord);