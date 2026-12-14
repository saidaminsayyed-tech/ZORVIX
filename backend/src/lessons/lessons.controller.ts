import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { LessonsService } from './lessons.service';

class AskLessonDto {
  @IsString()
  question: string;

  @IsOptional()
  @IsIn(['ask', 'explain_differently', 'explain_mistake'])
  mode?: 'ask' | 'explain_differently' | 'explain_mistake';

  @IsOptional()
  @IsString()
  language?: string;
}

class CompleteLessonDto {
  @IsOptional()
  @IsNumber()
  timeSpentMinutes?: number;
}

@ApiTags('Lessons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get()
  getMyLessons(@CurrentUser('userId') userId: string) {
    return this.lessonsService.getUserLessons(userId);
  }

  @Get(':id')
  getLesson(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Query('lang') lang?: string,
  ) {
    return this.lessonsService.getLessonWithContent(userId, id, lang);
  }

  @Post(':id/ask')
  askQuestion(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: AskLessonDto,
  ) {
    return this.lessonsService.askQuestion(
      userId,
      id,
      dto.question,
      dto.mode || 'ask',
      dto.language || 'uz',
    );
  }

  @Post(':id/complete')
  markCompleted(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: CompleteLessonDto,
  ) {
    return this.lessonsService.markCompleted(userId, id, dto.timeSpentMinutes || 15);
  }
}
