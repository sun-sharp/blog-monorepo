import { Module } from '@nestjs/common';
import { RouterModule } from '@nestjs/core';
import { CapitalController } from './capital.controller';
import { CapitalService } from './capital.service';
import { UserModule } from './user/user.module';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthModule } from 'src/jwt/jwt.module';
import { RoleModule } from './role/role.module';
import { MenuModule } from './menu/menu.module';
import { capitalMongooseModuleForRoot } from 'src/common/constant/mongoose';
import { ConfigurationModule } from './configuration/configuration.module';
import { CategoryModule } from './category/category.module';
import { ImageModule } from './image/image.module';
import { WaitForDoModule } from './wait-for-do/wait-for-do.module';
import { UricModule } from './uric/uric.module';
import { RepositoryModule } from './repository/repository.module';

@Module({
  imports: [
    capitalMongooseModuleForRoot,
    PassportModule,
    JwtAuthModule,
    UserModule,
    RoleModule,
    MenuModule,
    ConfigurationModule,
    CategoryModule,
    ImageModule,
    WaitForDoModule,
    UricModule,
    RepositoryModule,
    RouterModule.register([
      {
        path: 'capital',
        children: [
          {
            path: '/',
            module: UserModule,
          },
          {
            path: '/',
            module: RoleModule,
          },
          {
            path: '/',
            module: MenuModule,
          },
          {
            path: '/',
            module: ConfigurationModule,
          },
          {
            path: '/',
            module: CategoryModule,
          },
          {
            path: '/',
            module: ImageModule,
          },
          {
            path: '/',
            module: WaitForDoModule,
          },
          {
            path: '/',
            module: UricModule,
          },
          {
            path: '/',
            module: RepositoryModule,
          },
        ],
      },
    ]),
  ],
  controllers: [CapitalController],
  providers: [CapitalService],
  exports: [CapitalService],
})
export class CapitalModule {}
