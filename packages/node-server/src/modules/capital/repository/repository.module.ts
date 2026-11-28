import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Repository, RepositorySchema } from 'src/schemas/capital/repository.schema';
import { RepositoryService } from './repository.service';
import { GitService } from './git.service';
import { RepoFileService } from './repo-file.service';
import { RepoController } from './repo.controller';
import { useCustomConfig } from 'src/config';
import { UserModule } from '../user/user.module';
import { RoleModule } from '../role/role.module';
import { BuildService } from './build.service';

const customConfig = useCustomConfig();
const { capitalDatabaseName } = customConfig;

const REPOSITORY_MONGO_MODULE = MongooseModule.forFeature([{ name: Repository.name, schema: RepositorySchema }], capitalDatabaseName);

@Module({
  imports: [REPOSITORY_MONGO_MODULE, UserModule, forwardRef(() => RoleModule)],
  controllers: [RepoController],
  providers: [RepositoryService, GitService, RepoFileService, BuildService],
  exports: [RepositoryService, GitService, RepoFileService, BuildService],
})
export class RepositoryModule {}
