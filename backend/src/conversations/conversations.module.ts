import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Conversation, ConversationSchema } from './schemas/conversation.schema';
import { Message, MessageSchema } from './schemas/message.schema';
import { StudentProfile, StudentProfileSchema } from '../students/schemas/student-profile.schema';
import { LessonProgress, LessonProgressSchema } from '../lessons/schemas/lesson-progress.schema';
import { AssessmentAttempt, AssessmentAttemptSchema } from '../assessments/schemas/assessment-attempt.schema';
import { ConversationsService } from './conversations.service';
import { ConversationsController } from './conversations.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
      { name: StudentProfile.name, schema: StudentProfileSchema },
      { name: LessonProgress.name, schema: LessonProgressSchema },
      { name: AssessmentAttempt.name, schema: AssessmentAttemptSchema },
    ]),
  ],
  controllers: [ConversationsController],
  providers: [ConversationsService],
  exports: [ConversationsService, MongooseModule],
})
export class ConversationsModule {}
