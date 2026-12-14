import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LearningPath, LearningPathSchema } from './schemas/learning-path.schema';
import { LearningModule as LearningModuleEntity, LearningModuleSchema } from './schemas/learning-module.schema';
import { Lesson, LessonSchema } from '../lessons/schemas/lesson.schema';
import { LessonProgress, LessonProgressSchema } from '../lessons/schemas/lesson-progress.schema';
import { AssessmentAttempt, AssessmentAttemptSchema } from '../assessments/schemas/assessment-attempt.schema';
import { AssessmentsModule } from '../assessments/assessments.module';
import {
  SubjectLearningProgress,
  SubjectLearningProgressSchema,
} from './schemas/subject-learning-progress.schema';
import { LearningService } from './learning.service';
import { LearningController } from './learning.controller';

@Module({
  imports: [
    AssessmentsModule,
    MongooseModule.forFeature([
      { name: LearningPath.name, schema: LearningPathSchema },
      { name: LearningModuleEntity.name, schema: LearningModuleSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LessonProgress.name, schema: LessonProgressSchema },
      { name: AssessmentAttempt.name, schema: AssessmentAttemptSchema },
      { name: SubjectLearningProgress.name, schema: SubjectLearningProgressSchema },
    ]),
  ],
  controllers: [LearningController],
  providers: [LearningService],
  exports: [LearningService, MongooseModule],
})
export class LearningModule {}
