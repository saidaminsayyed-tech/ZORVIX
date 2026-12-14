import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Challenge, ChallengeSchema } from './schemas/challenge.schema';
import { ChallengeSubmission, ChallengeSubmissionSchema } from './schemas/challenge-submission.schema';
import { Achievement, AchievementSchema } from './schemas/achievement.schema';
import { ChallengesService } from './challenges.service';
import { ChallengesController } from './challenges.controller';
import { StudentsModule } from '../students/students.module';

@Module({
  imports: [
    StudentsModule,
    MongooseModule.forFeature([
      { name: Challenge.name, schema: ChallengeSchema },
      { name: ChallengeSubmission.name, schema: ChallengeSubmissionSchema },
      { name: Achievement.name, schema: AchievementSchema },
    ]),
  ],
  controllers: [ChallengesController],
  providers: [ChallengesService],
  exports: [ChallengesService, MongooseModule],
})
export class ChallengesModule {}
