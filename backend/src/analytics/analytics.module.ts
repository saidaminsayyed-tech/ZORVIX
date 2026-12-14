import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StudentProfile, StudentProfileSchema } from '../students/schemas/student-profile.schema';
import { SkillResult, SkillResultSchema } from '../students/schemas/skill-result.schema';
import { LessonProgress, LessonProgressSchema } from '../lessons/schemas/lesson-progress.schema';
import { Lesson, LessonSchema } from '../lessons/schemas/lesson.schema';
import { LearningPath, LearningPathSchema } from '../learning/schemas/learning-path.schema';
import { AssessmentAttempt, AssessmentAttemptSchema } from '../assessments/schemas/assessment-attempt.schema';
import { VoiceInterview, VoiceInterviewSchema } from '../voice-interview/schemas/voice-interview.schema';
import { Project, ProjectSchema } from '../projects/schemas/project.schema';
import { ChallengeSubmission, ChallengeSubmissionSchema } from '../challenges/schemas/challenge-submission.schema';
import { Challenge, ChallengeSchema } from '../challenges/schemas/challenge.schema';
import { GrowthTask, GrowthTaskSchema } from '../growth-plans/schemas/growth-task.schema';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StudentProfile.name, schema: StudentProfileSchema },
      { name: SkillResult.name, schema: SkillResultSchema },
      { name: LessonProgress.name, schema: LessonProgressSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LearningPath.name, schema: LearningPathSchema },
      { name: AssessmentAttempt.name, schema: AssessmentAttemptSchema },
      { name: VoiceInterview.name, schema: VoiceInterviewSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: ChallengeSubmission.name, schema: ChallengeSubmissionSchema },
      { name: Challenge.name, schema: ChallengeSchema },
      { name: GrowthTask.name, schema: GrowthTaskSchema },
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
