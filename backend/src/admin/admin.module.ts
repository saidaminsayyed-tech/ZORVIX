import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminLog, AdminLogSchema } from './schemas/admin-log.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { StudentProfile, StudentProfileSchema } from '../students/schemas/student-profile.schema';
import { Interest, InterestSchema } from '../interests/schemas/interest.schema';
import { CareerCategory, CareerCategorySchema } from '../careers/schemas/career-category.schema';
import { Lesson, LessonSchema } from '../lessons/schemas/lesson.schema';
import { LessonProgress, LessonProgressSchema } from '../lessons/schemas/lesson-progress.schema';
import { Assessment, AssessmentSchema } from '../assessments/schemas/assessment.schema';
import { Question, QuestionSchema } from '../assessments/schemas/question.schema';
import { AssessmentAttempt, AssessmentAttemptSchema } from '../assessments/schemas/assessment-attempt.schema';
import { Project, ProjectSchema } from '../projects/schemas/project.schema';
import { Challenge, ChallengeSchema } from '../challenges/schemas/challenge.schema';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AdminLog.name, schema: AdminLogSchema },
      { name: User.name, schema: UserSchema },
      { name: StudentProfile.name, schema: StudentProfileSchema },
      { name: Interest.name, schema: InterestSchema },
      { name: CareerCategory.name, schema: CareerCategorySchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LessonProgress.name, schema: LessonProgressSchema },
      { name: Assessment.name, schema: AssessmentSchema },
      { name: Question.name, schema: QuestionSchema },
      { name: AssessmentAttempt.name, schema: AssessmentAttemptSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Challenge.name, schema: ChallengeSchema },
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
