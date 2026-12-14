import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GrowthPlan, GrowthPlanSchema } from './schemas/growth-plan.schema';
import { GrowthTask, GrowthTaskSchema } from './schemas/growth-task.schema';
import { StudentProfile, StudentProfileSchema } from '../students/schemas/student-profile.schema';
import { AssessmentAttempt, AssessmentAttemptSchema } from '../assessments/schemas/assessment-attempt.schema';
import { GrowthPlansService } from './growth-plans.service';
import { GrowthPlansController } from './growth-plans.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GrowthPlan.name, schema: GrowthPlanSchema },
      { name: GrowthTask.name, schema: GrowthTaskSchema },
      { name: StudentProfile.name, schema: StudentProfileSchema },
      { name: AssessmentAttempt.name, schema: AssessmentAttemptSchema },
    ]),
  ],
  controllers: [GrowthPlansController],
  providers: [GrowthPlansService],
  exports: [GrowthPlansService, MongooseModule],
})
export class GrowthPlansModule {}
