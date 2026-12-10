import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MedicationService } from './medication.service';
import { MedicationController } from './medication.controller';
import { MedicationRecord, MedicationRecordSchema } from 'src/schemas/blog/medication-record.schema';
import { MedicationPlan, MedicationPlanSchema } from 'src/schemas/blog/medication-plan.schema';
import { Medicine, MedicineSchema } from 'src/schemas/blog/medicine.schema';
import { JwtStrategy } from 'src/jwt/jwt.strategy';
import { UserModule } from 'src/modules/capital/user/user.module';
import { RoleModule } from 'src/modules/capital/role/role.module';
import { useCustomConfig } from 'src/config';

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

const MEDICATION_MONGO_MODULE = MongooseModule.forFeature(
  [
    { name: MedicationRecord.name, schema: MedicationRecordSchema },
    { name: MedicationPlan.name, schema: MedicationPlanSchema },
    { name: Medicine.name, schema: MedicineSchema },
  ],
  blogDatabaseName,
);

@Module({
  imports: [
    MEDICATION_MONGO_MODULE,
    UserModule,
    forwardRef(() => RoleModule),
  ],
  controllers: [MedicationController],
  providers: [MedicationService, JwtStrategy],
  exports: [MedicationService],
})
export class MedicationModule {}