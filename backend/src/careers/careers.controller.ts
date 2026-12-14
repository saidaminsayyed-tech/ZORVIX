import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { CareersService } from './careers.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class SelectCareerDto {
  @IsString()
  careerSlug: string;
}

@ApiTags('Careers')
@Controller('careers')
export class CareersController {
  constructor(private readonly careersService: CareersService) {}

  @Get()
  findAll(@Query('search') search?: string) {
    return this.careersService.findAll(search);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.careersService.findBySlug(slug);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('select')
  selectCareer(@CurrentUser('userId') userId: string, @Body() dto: SelectCareerDto) {
    return this.careersService.selectCareer(userId, dto.careerSlug);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('recommend')
  recommend(@CurrentUser('userId') userId: string, @Query('lang') lang = 'uz') {
    return this.careersService.recommendCareers(userId, lang);
  }
}
