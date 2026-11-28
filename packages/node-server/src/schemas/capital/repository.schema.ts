import { SchemaFactory, Prop, Schema } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/**
 * @description 用户登记的 Git 仓库
 * @export
 * @class Repository
 * @extends {Document}
 */
@Schema({
  versionKey: false,
  timestamps: true,
})
export class Repository extends Document {
  // 用户id
  @Prop({ required: true, index: true })
  userId: string;

  // 仓库展示名
  @Prop({ required: true })
  name: string;

  // 服务器上已有仓库的绝对路径
  @Prop({ required: true })
  localPath: string;

  // 远程地址（只做展示，实际操作使用仓库内配置的 origin）
  @Prop()
  remoteUrl: string;

  // 默认操作分支
  @Prop({ default: 'main' })
  branch: string;

  // 上次拉取/推送时间
  @Prop()
  lastSyncAt: Date;

  // 备注
  @Prop()
  remark: string;

  // timestamps 自动生成
  createdAt?: Date;
  updatedAt?: Date;
}

export const RepositorySchema = SchemaFactory.createForClass(Repository);

// 同一用户下仓库名不重复
RepositorySchema.index({ userId: 1, name: 1 }, { unique: true });

// 同一 localPath 只允许被登记一次，避免多人同时操作同一目录
RepositorySchema.index({ localPath: 1 }, { unique: true });
