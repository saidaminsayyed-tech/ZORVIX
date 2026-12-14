import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Assessment, AssessmentSchema } from './schemas/assessment.schema';
import { Question, QuestionSchema } from './schemas/question.schema';
import { AssessmentAttempt, AssessmentAttemptSchema } from './schemas/assessment-attempt.schema';
import { Lesson, LessonSchema } from '../lessons/schemas/lesson.schema';
import { LearningModule as LearningModuleDoc, LearningModuleSchema } from '../learning/schemas/learning-module.schema';
import { AssessmentsService } from './assessments.service';
import { AssessmentsController } from './assessments.controller';
import { StudentsModule } from '../students/students.module';

@Module({
  imports: [
    StudentsModule,
    MongooseModule.forFeature([
      { name: Assessment.name, schema: AssessmentSchema },
      { name: Question.name, schema: QuestionSchema },
      { name: AssessmentAttempt.name, schema: AssessmentAttemptSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LearningModuleDoc.name, schema: LearningModuleSchema },
    ]),
  ],
  controllers: [AssessmentsController],
  providers: [AssessmentsService],
  exports: [AssessmentsService, MongooseModule],
})
export class AssessmentsModule {}
