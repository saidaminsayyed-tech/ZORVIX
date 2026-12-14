import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Lesson, LessonSchema } from './schemas/lesson.schema';
import { LessonProgress, LessonProgressSchema } from './schemas/lesson-progress.schema';
import {
  LearningModule as LearningModuleEntity,
  LearningModuleSchema,
} from '../learning/schemas/learning-module.schema';
import {
  SubjectLearningProgress,
  SubjectLearningProgressSchema,
} from '../learning/schemas/subject-learning-progress.schema';
import { LearningPath, LearningPathSchema } from '../learning/schemas/learning-path.schema';
import { LessonsService } from './lessons.service';
import { LessonsController } from './lessons.controller';
import { StudentsModule } from '../students/students.module';

@Module({
  imports: [
    StudentsModule,
    MongooseModule.forFeature([
      { name: Lesson.name, schema: LessonSchema },
      { name: LessonProgress.name, schema: LessonProgressSchema },
      { name: LearningModuleEntity.name, schema: LearningModuleSchema },
      { name: SubjectLearningProgress.name, schema: SubjectLearningProgressSchema },
      { name: LearningPath.name, schema: LearningPathSchema },
    ]),
  ],
  controllers: [LessonsController],
  providers: [LessonsService],
  exports: [LessonsService, MongooseModule],
})
export class LessonsModule {}
