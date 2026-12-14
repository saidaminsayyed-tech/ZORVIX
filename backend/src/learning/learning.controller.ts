import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { LearningService } from './learning.service';
import { KnowledgeLevel } from '../common/enums/skillmap.enums';
import { LEARNING_SUBJECTS } from './schemas/subject-learning-progress.schema';
import type { LearningSubject } from './schemas/subject-learning-progress.schema';

class SubjectDto {
  @IsIn(LEARNING_SUBJECTS)
  subject: LearningSubject;

  @IsOptional()
  @IsString()
  language?: string;
}

class PlacementAnswerDto extends SubjectDto {
  @IsString()
  questionId: string;

  @IsString()
  @MaxLength(300)
  answer: string;
}

class SelectEnglishLevelDto {
  @IsEnum(KnowledgeLevel)
  level: KnowledgeLevel;

  @IsOptional()
  @IsString()
  language?: string;
}

class GenerateSubjectLessonDto extends SubjectDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  learningRequest?: string;

}

class CreateLearningPathDto {
  @IsIn(LEARNING_SUBJECTS)
  subject: LearningSubject;

  @IsString()
  learningGoal: string;

  @IsEnum(KnowledgeLevel)
  knowledgeLevel: KnowledgeLevel;

  @IsOptional()
  @IsString()
  language?: string;
}

@ApiTags('Learning')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('learning')
export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  @Get('subjects')
  getSubjectStatuses(@CurrentUser('userId') userId: string) {
    return this.learningService.getSubjectStatuses(userId);
  }

  @Post('placement/english-level')
  selectEnglishLevel(
    @CurrentUser('userId') userId: string,
    @Body() dto: SelectEnglishLevelDto,
  ) {
    return this.learningService.selectEnglishLevel(
      userId,
      dto.level,
      dto.language || 'uz',
    );
  }

  @Post('placement/start')
  startPlacement(@CurrentUser('userId') userId: string, @Body() dto: SubjectDto) {
    return this.learningService.startPlacement(userId, dto.subject, dto.language || 'uz');
  }

  @Post('placement/answer')
  answerPlacement(@CurrentUser('userId') userId: string, @Body() dto: PlacementAnswerDto) {
    return this.learningService.answerPlacement(
      userId,
      dto.subject,
      dto.questionId,
      dto.answer,
      dto.language || 'uz',
    );
  }

  @Get('recommendation')
  recommendSubject(
    @CurrentUser('userId') userId: string,
    @Query('language') language?: string,
  ) {
    return this.learningService.recommendSubject(userId, language || 'uz');
  }

  @Post('lessons/generate')
  generateSubjectLesson(
    @CurrentUser('userId') userId: string,
    @Body() dto: GenerateSubjectLessonDto,
  ) {
    return this.learningService.generateSubjectLesson(
      userId,
      dto.subject,
      dto.learningRequest || '',
      dto.language || 'uz',
    );
  }

  @Post('paths')
  createPath(@CurrentUser('userId') userId: string, @Body() dto: CreateLearningPathDto) {
    return this.learningService.createPersonalizedPath(userId, dto);
  }

  @Get('paths')
  getPaths(@CurrentUser('userId') userId: string) {
    return this.learningService.getUserPaths(userId);
  }

  @Get('paths/:id')
  getPathDetails(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.learningService.getPathDetails(userId, id);
  }
}
