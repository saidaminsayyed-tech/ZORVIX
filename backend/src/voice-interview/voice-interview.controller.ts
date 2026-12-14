import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { VoiceInterviewService } from './voice-interview.service';
import { KnowledgeLevel } from '../common/enums/skillmap.enums';

class StartInterviewDto {
  @IsString()
  subject: string;

  @IsOptional()
  @IsEnum(KnowledgeLevel)
  difficulty?: KnowledgeLevel;

  @IsOptional()
  @IsString()
  language?: string;
}

class AnswerInterviewDto {
  @IsOptional()
  @IsString()
  text?: string;
}

@ApiTags('Voice Interview')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('voice-interview')
export class VoiceInterviewController {
  constructor(private readonly voiceService: VoiceInterviewService) {}

  @Post('start')
  start(@CurrentUser('userId') userId: string, @Body() dto: StartInterviewDto) {
    return this.voiceService.startInterview(
      userId,
      dto.subject,
      dto.difficulty || KnowledgeLevel.BEGINNER,
      dto.language || 'uz',
    );
  }

  @Post(':id/answer')
  @UseInterceptors(FileInterceptor('audio', { limits: { fileSize: 15 * 1024 * 1024 } }))
  answer(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: AnswerInterviewDto,
    @UploadedFile() audio?: Express.Multer.File,
  ) {
    return this.voiceService.submitAnswer(userId, id, dto.text, audio);
  }

  @Post(':id/pause')
  pause(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.voiceService.pauseInterview(userId, id);
  }

  @Post(':id/end')
  end(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.voiceService.endInterview(userId, id);
  }

  @Get('history')
  history(@CurrentUser('userId') userId: string) {
    return this.voiceService.getHistory(userId);
  }

  @Get(':id')
  details(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.voiceService.getDetails(userId, id);
  }

  @Delete(':id/audio')
  deleteAudio(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.voiceService.deleteAudioPrivacy(userId, id);
  }
}
