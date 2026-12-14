import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNumber, IsString, Max, Min } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SkillBattleService } from './skill-battle.service';

class CreateBattleDto {
  @IsString()
  title: string;

  @IsString()
  skillCategory: string;
}

class SubmitBattleScoreDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  score: number;
}

@ApiTags('Skill Battle')
@Controller('skill-battle')
export class SkillBattleController {
  constructor(private readonly skillBattleService: SkillBattleService) {}

  @Get()
  list() {
    return this.skillBattleService.listBattles();
  }

  @Get('leaderboard')
  leaderboard() {
    return this.skillBattleService.getLeaderboard();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('friend-challenge')
  createFriend(@CurrentUser('userId') userId: string, @Body() dto: CreateBattleDto) {
    return this.skillBattleService.createFriendChallenge(userId, dto.title, dto.skillCategory);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post(':id/submit')
  submit(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: SubmitBattleScoreDto,
  ) {
    return this.skillBattleService.joinAndSubmitScore(userId, id, dto.score);
  }
}
