import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { VoiceInterview, VoiceInterviewSchema } from './schemas/voice-interview.schema';
import { InterviewMessage, InterviewMessageSchema } from './schemas/interview-message.schema';
import { VoiceInterviewService } from './voice-interview.service';
import { VoiceInterviewController } from './voice-interview.controller';
import { StudentsModule } from '../students/students.module';

@Module({
  imports: [
    StudentsModule,
    MongooseModule.forFeature([
      { name: VoiceInterview.name, schema: VoiceInterviewSchema },
      { name: InterviewMessage.name, schema: InterviewMessageSchema },
    ]),
  ],
  controllers: [VoiceInterviewController],
  providers: [VoiceInterviewService],
  exports: [VoiceInterviewService, MongooseModule],
})
export class VoiceInterviewModule {}
