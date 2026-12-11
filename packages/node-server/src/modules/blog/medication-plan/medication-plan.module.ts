import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MedicationPlanService } from './medication-plan.service';
import { MedicationPlanController } from './medication-plan.controller';
import { MedicationPlan, MedicationPlanSchema } from 'src/schemas/blog/medication-plan.schema';
import { JwtStrategy } from 'src/jwt/jwt.strategy';
import { UserModule } from 'src/modules/capital/user/user.module';
import { RoleModule } from 'src/modules/capital/role/role.module';
import { useCustomConfig } from 'src/config';

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

@Module({
  imports: [
    MongooseModule.forFeature([{ name: MedicationPlan.name, schema: MedicationPlanSchema }], blogDatabaseName),
    UserModule,
    RoleModule,
  ],
  controllers: [MedicationPlanController],
  providers: [MedicationPlanService, JwtStrategy],
  exports: [MedicationPlanService],
})
export class MedicationPlanModule {}