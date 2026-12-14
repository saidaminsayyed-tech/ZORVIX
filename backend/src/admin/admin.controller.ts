import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '../common/enums/skillmap.enums';
import { AdminService } from './admin.service';

class ToggleUserStatusDto {
  @IsBoolean()
  isSuspended: boolean;
}

class CreateCategoryDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  icon?: string;
}

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('users')
  listUsers(
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('page') page = '1',
  ) {
    return this.adminService.listUsers(search, role, Number(page) || 1);
  }

  @Get('students')
  listStudents(@Query('search') search?: string) {
    return this.adminService.listStudents(search);
  }

  @Patch('users/:id/status')
  toggleUserStatus(
    @CurrentUser('userId') adminId: string,
    @Param('id') id: string,
    @Body() dto: ToggleUserStatusDto,
  ) {
    return this.adminService.toggleUserStatus(adminId, id, dto.isSuspended);
  }

  @Delete('users/:id')
  deleteUser(
    @CurrentUser('userId') adminId: string,
    @Param('id') id: string,
  ) {
    return this.adminService.deleteUser(adminId, id);
  }

  @Get('categories')
  listCategories() {
    return this.adminService.listCategories();
  }

  @Post('categories')
  createCategory(@CurrentUser('userId') adminId: string, @Body() dto: CreateCategoryDto) {
    return this.adminService.createCategory(adminId, dto);
  }

  @Get('careers')
  listCareers() {
    return this.adminService.listCareers();
  }

  @Post('careers')
  createCareer(@CurrentUser('userId') adminId: string, @Body() dto: any) {
    return this.adminService.createCareer(adminId, dto);
  }

  @Get('lessons')
  listLessons() {
    return this.adminService.listLessonTemplates();
  }

  @Post('lessons')
  createLesson(@CurrentUser('userId') adminId: string, @Body() dto: any) {
    return this.adminService.createLessonTemplate(adminId, dto);
  }

  @Get('assessments')
  listAssessments() {
    return this.adminService.listAssessmentsAndQuestions();
  }

  @Get('challenges')
  listChallenges() {
    return this.adminService.listChallenges();
  }

  @Post('challenges')
  createChallenge(@CurrentUser('userId') adminId: string, @Body() dto: any) {
    return this.adminService.createChallenge(adminId, dto);
  }

  @Get('projects')
  listProjects() {
    return this.adminService.listProjects();
  }

  @Get('logs')
  getLogs() {
    return this.adminService.getLogs();
  }
}
