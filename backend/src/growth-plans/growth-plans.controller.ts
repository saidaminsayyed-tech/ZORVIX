import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GrowthPlansService } from './growth-plans.service';

class GeneratePlanDto {
  @IsOptional()
  @IsString()
  focusArea?: string;
}

class AddTaskDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsIn(['daily', 'weekly', 'monthly', 'personal'])
  horizon?: 'daily' | 'weekly' | 'monthly' | 'personal';
}

@ApiTags('Growth Plans')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('growth-plans')
export class GrowthPlansController {
  constructor(private readonly growthPlansService: GrowthPlansService) {}

  @Get()
  getActive(@CurrentUser('userId') userId: string) {
    return this.growthPlansService.getActivePlan(userId);
  }

  @Post('generate')
  generate(
    @CurrentUser('userId') userId: string,
    @Body() dto: GeneratePlanDto,
    @Query('lang') lang = 'uz',
  ) {
    return this.growthPlansService.generatePlan(userId, dto.focusArea, lang);
  }

  @Post(':planId/tasks')
  addTask(
    @CurrentUser('userId') userId: string,
    @Param('planId') planId: string,
    @Body() dto: AddTaskDto,
  ) {
    return this.growthPlansService.addTask(userId, planId, dto.title, dto.horizon || 'personal');
  }

  @Patch('tasks/:taskId/toggle')
  toggleTask(@CurrentUser('userId') userId: string, @Param('taskId') taskId: string) {
    return this.growthPlansService.toggleTask(userId, taskId);
  }

  @Delete('tasks/:taskId')
  deleteTask(@CurrentUser('userId') userId: string, @Param('taskId') taskId: string) {
    return this.growthPlansService.deleteTask(userId, taskId);
  }
}
