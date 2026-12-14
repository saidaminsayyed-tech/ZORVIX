import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AIService } from './ai.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

class SpeechRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  text: string;

  @IsOptional()
  @IsIn(['uz', 'ru', 'en'])
  language?: string;
}

@ApiTags('AI')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AIController {
  constructor(private readonly aiService: AIService) {}

  @Get('status')
  getStatus() {
    return {
      openaiConfigured: this.aiService.isConfigured(),
      mode: this.aiService.isConfigured() ? 'live' : 'development-mock',
    };
  }

  @Post('speech')
  synthesizeSpeech(@Body() dto: SpeechRequestDto) {
    return this.aiService.synthesizeSpeech(dto.text, dto.language || 'uz');
  }
}
