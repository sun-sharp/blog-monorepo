import { SchemaFactory, Prop, Schema } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ versionKey: false })
export class Medicine extends Document {
  @Prop() userId: string;

  // --- 基础信息 ---
  @Prop() name: string;           // 药品名称
  @Prop() spec: string;           // 规格 (如：0.1% 15g)
  @Prop() icon: string;           // 图标 (列表左侧正方形小图)
  @Prop() images: string[];       // 药品实拍图片 (图3药盒图)
  @Prop() remark: string;         // 备注 (如：睡前清洗痤疮患处...)

  // --- 库存信息 ---
  @Prop() stock: number;          // 当前余量
  @Prop() unit: string;           // 单位 (片/吸/单位)
  @Prop() stockThreshold: number; // 余量阈值 (低于此值报警)
  @Prop() expireDate: string;     // 过期时间 yyyy-MM-dd

  // --- 分类信息 ---
  @Prop() boxType: string;        // 所属药箱 (如：皮肤、高尿酸、仪器)
  @Prop() category: string;       // 药品归类 (如：痤疮、抗过敏)
  @Prop() status: number;         // 1 服用中 / 0 停用
  @Prop() createTime: string;
  @Prop() updateTime: string;
}
export const MedicineSchema = SchemaFactory.createForClass(Medicine);