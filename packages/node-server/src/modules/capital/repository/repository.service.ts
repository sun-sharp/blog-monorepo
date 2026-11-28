import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateRepositoryDto } from './dto/create-repository.dto';
import { UpdateRepositoryDto } from './dto/update-repository.dto';
import { Repository } from 'src/schemas/capital/repository.schema';
import { useCustomConfig } from 'src/config';

const customConfig = useCustomConfig();
const { capitalDatabaseName } = customConfig;

@Injectable()
export class RepositoryService {
  constructor(
    @InjectModel(Repository.name, capitalDatabaseName)
    private readonly repoModel: Model<Repository>,
  ) {}

  async create(userId: string, dto: CreateRepositoryDto): Promise<Repository> {
    return this.repoModel.create({ ...dto, userId });
  }

  async list(userId: string): Promise<Repository[]> {
    return this.repoModel.find({ userId }).sort({ updatedAt: -1 }).exec();
  }

  /** 按 id 取仓库，并校验归属，防止越权操作别人的目录 */
  async findOwned(id: string, userId: string): Promise<Repository> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('仓库不存在');
    }
    const repo = await this.repoModel.findOne({ _id: id, userId }).exec();
    if (!repo) throw new NotFoundException('仓库不存在');
    return repo;
  }

  async update(id: string, userId: string, dto: UpdateRepositoryDto): Promise<Repository> {
    await this.findOwned(id, userId);
    const updated = await this.repoModel.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!updated) throw new NotFoundException('仓库不存在');
    return updated;
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.findOwned(id, userId);
    await this.repoModel.deleteOne({ _id: id }).exec();
    // 注意：只删除记录，不动服务器上的目录
  }

  /** 更新 lastSyncAt */
  async touch(id: string): Promise<void> {
    await this.repoModel.updateOne({ _id: id }, { lastSyncAt: new Date() }).exec();
  }

  async updateBranch(id: string, branch: string): Promise<void> {
    await this.repoModel.updateOne({ _id: id }, { branch }).exec();
  }
}
