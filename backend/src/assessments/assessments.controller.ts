import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNumber, IsObject, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AssessmentsService } from './assessments.service';

class GenerateAssessmentDto {
  @IsString()
  lessonId: string;

  @IsOptional()
  @IsNumber()
  questionCount?: number;

  @IsOptional()
  @IsString()
  language?: string;
}

class SubmitAssessmentDto {
  @IsObject()
  answers: Record<string, string>;
}

@ApiTags('Assessments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assessments')
export class AssessmentsController {
  constructor(private readonly assessmentsService: AssessmentsService) {}

  @Post('generate')
  generate(@CurrentUser('userId') userId: string, @Body() dto: GenerateAssessmentDto) {
    return this.assessmentsService.generateForLesson(
      userId,
      dto.lessonId,
      dto.questionCount || 6,
      dto.language,
    );
  }

  @Get('history')
  getHistory(@CurrentUser('userId') userId: string) {
    return this.assessmentsService.getHistory(userId);
  }

  @Get()
  getMyAssessments(
    @CurrentUser('userId') userId: string,
    @Query('lessonId') lessonId?: string,
  ) {
    return this.assessmentsService.getMyAssessments(userId, lessonId);
  }

  @Get(':id')
  getOne(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.assessmentsService.getAssessment(userId, id);
  }

  @Post(':id/submit')
  submit(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: SubmitAssessmentDto,
  ) {
    return this.assessmentsService.submitAttempt(userId, id, dto.answers);
  }
}
