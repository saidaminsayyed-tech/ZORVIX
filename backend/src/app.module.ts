import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { CommonModule } from './common/common.module';
import { AIModule } from './ai/ai.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { StudentsModule } from './students/students.module';
import { InterestsModule } from './interests/interests.module';
import { CareersModule } from './careers/careers.module';
import { LearningModule } from './learning/learning.module';
import { LessonsModule } from './lessons/lessons.module';
import { AssessmentsModule } from './assessments/assessments.module';
import { ProjectsModule } from './projects/projects.module';
import { ChallengesModule } from './challenges/challenges.module';
import { SkillBattleModule } from './skill-battle/skill-battle.module';
import { GrowthPlansModule } from './growth-plans/growth-plans.module';
import { VoiceInterviewModule } from './voice-interview/voice-interview.module';
import { ConversationsModule } from './conversations/conversations.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/skillmap',
      }),
    }),
    CommonModule,
    AIModule,
    AuthModule,
    UsersModule,
    StudentsModule,
    InterestsModule,
    CareersModule,
    LearningModule,
    LessonsModule,
    AssessmentsModule,
    ProjectsModule,
    ChallengesModule,
    SkillBattleModule,
    GrowthPlansModule,
    VoiceInterviewModule,
    ConversationsModule,
    AnalyticsModule,
    NotificationsModule,
    AdminModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
