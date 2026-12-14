import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ChallengesService } from './challenges.service';

class SubmitChallengeDto {
  @IsString()
  solutionText: string;

  @IsOptional()
  @IsString()
  language?: string;
}

@ApiTags('Challenges')
@Controller('challenges')
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  @Get()
  findAll(@Query('frequency') frequency?: string, @Query('category') category?: string) {
    return this.challengesService.findAll(frequency, category);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('my-history')
  getHistory(@CurrentUser('userId') userId: string) {
    return this.challengesService.getHistoryAndAchievements(userId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post(':id/submit')
  submit(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: SubmitChallengeDto,
  ) {
    return this.challengesService.submitSolution(
      userId,
      id,
      dto.solutionText,
      dto.language || 'uz',
    );
  }
}
