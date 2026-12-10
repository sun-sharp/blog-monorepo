import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MedicineService } from './medicine.service';
import { MedicineController } from './medicine.controller';
import { Medicine, MedicineSchema } from 'src/schemas/blog/medicine.schema';
import { MedicationPlan, MedicationPlanSchema } from 'src/schemas/blog/medication-plan.schema';
import { JwtStrategy } from 'src/jwt/jwt.strategy';
import { UserModule } from 'src/modules/capital/user/user.module';
import { RoleModule } from 'src/modules/capital/role/role.module';
import { useCustomConfig } from 'src/config';

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

const MEDICINE_MONGO_MODULE = MongooseModule.forFeature(
  [
    { name: Medicine.name, schema: MedicineSchema },
    { name: MedicationPlan.name, schema: MedicationPlanSchema },
  ],
  blogDatabaseName,
);

@Module({
  imports: [
    MEDICINE_MONGO_MODULE,
    UserModule,
    forwardRef(() => RoleModule),
  ],
  controllers: [MedicineController],
  providers: [MedicineService, JwtStrategy],
  exports: [MedicineService],
})
export class MedicineModule {}