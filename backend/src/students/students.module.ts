import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StudentProfile, StudentProfileSchema } from './schemas/student-profile.schema';
import { SkillResult, SkillResultSchema } from './schemas/skill-result.schema';
import { LessonProgress, LessonProgressSchema } from '../lessons/schemas/lesson-progress.schema';
import { AssessmentAttempt, AssessmentAttemptSchema } from '../assessments/schemas/assessment-attempt.schema';
import { Project, ProjectSchema } from '../projects/schemas/project.schema';
import { VoiceInterview, VoiceInterviewSchema } from '../voice-interview/schemas/voice-interview.schema';
import { StudentsService } from './students.service';
import { StudentsController } from './students.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StudentProfile.name, schema: StudentProfileSchema },
      { name: SkillResult.name, schema: SkillResultSchema },
      { name: LessonProgress.name, schema: LessonProgressSchema },
      { name: AssessmentAttempt.name, schema: AssessmentAttemptSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: VoiceInterview.name, schema: VoiceInterviewSchema },
    ]),
  ],
  controllers: [StudentsController],
  providers: [StudentsService],
  exports: [StudentsService, MongooseModule],
})
export class StudentsModule {}
