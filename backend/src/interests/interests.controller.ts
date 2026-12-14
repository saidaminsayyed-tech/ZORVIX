import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString } from 'class-validator';
import { InterestsService } from './interests.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class SaveInterestsDto {
  @IsArray()
  @IsString({ each: true })
  selectedInterests: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  customInterests?: string[];
}

@ApiTags('Interests')
@Controller('interests')
export class InterestsController {
  constructor(private readonly interestsService: InterestsService) {}

  @Get()
  findAll(@Query('search') search?: string) {
    return this.interestsService.findAll(search);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('select')
  saveSelection(@CurrentUser('userId') userId: string, @Body() dto: SaveInterestsDto) {
    return this.interestsService.saveUserInterests(
      userId,
      dto.selectedInterests,
      dto.customInterests || [],
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('recommend')
  recommend(@CurrentUser('userId') userId: string, @Query('lang') lang = 'uz') {
    return this.interestsService.recommendInterests(userId, lang);
  }
}
