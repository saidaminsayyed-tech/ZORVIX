import { Controller, Get, Patch, Post, Body, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { StudentsService } from './students.service';
import { KnowledgeLevel } from '../common/enums/skillmap.enums';

class UpdateStudentProfileDto {
  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsString()
  selectedCareer?: string;

  @IsOptional()
  @IsEnum(KnowledgeLevel)
  knowledgeLevel?: KnowledgeLevel;

  @IsOptional()
  @IsBoolean()
  participateInSkillBattle?: boolean;

  @IsOptional()
  @IsBoolean()
  publicPortfolioEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  isMinorMode?: boolean;
}

@ApiTags('Students')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get('profile')
  getProfile(@CurrentUser('userId') userId: string) {
    return this.studentsService.getOrCreateProfile(userId);
  }

  @Patch('profile')
  updateProfile(@CurrentUser('userId') userId: string, @Body() dto: UpdateStudentProfileDto) {
    return this.studentsService.updateProfile(userId, dto);
  }

  @Get('skill-universe')
  getSkillUniverse(@CurrentUser('userId') userId: string) {
    return this.studentsService.getSkillUniverse(userId);
  }

  @Post('talent-analysis')
  analyzeTalent(@CurrentUser('userId') userId: string, @Query('lang') lang = 'uz') {
    return this.studentsService.analyzeTalent(userId, lang);
  }
}
