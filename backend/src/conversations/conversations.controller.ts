import { Controller, Get, Post, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ConversationsService } from './conversations.service';

class CreateConversationDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsIn(['chat', 'mentor'])
  mode?: 'chat' | 'mentor';

  @IsOptional()
  @IsString()
  language?: string;
}

class SendMessageDto {
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  language?: string;
}

@ApiTags('Conversations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  list(@CurrentUser('userId') userId: string, @Query('mode') mode?: 'chat' | 'mentor') {
    return this.conversationsService.listConversations(userId, mode);
  }

  @Post()
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateConversationDto) {
    return this.conversationsService.createConversation(
      userId,
      dto.title || 'New Conversation',
      dto.mode || 'chat',
      dto.language || 'uz',
    );
  }

  @Get(':id')
  getMessages(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.conversationsService.getMessages(userId, id);
  }

  @Post(':id/messages')
  sendMessage(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.conversationsService.sendMessage(userId, id, dto.content, dto.language);
  }

  @Delete(':id')
  remove(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.conversationsService.deleteConversation(userId, id);
  }
}
