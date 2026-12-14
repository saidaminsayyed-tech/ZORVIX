import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Conversation } from './schemas/conversation.schema';
import { Message } from './schemas/message.schema';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { LessonProgress } from '../lessons/schemas/lesson-progress.schema';
import { AssessmentAttempt } from '../assessments/schemas/assessment-attempt.schema';
import { AIService } from '../ai/ai.service';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectModel(Conversation.name) private readonly conversationModel: Model<Conversation>,
    @InjectModel(Message.name) private readonly messageModel: Model<Message>,
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgress>,
    @InjectModel(AssessmentAttempt.name) private readonly attemptModel: Model<AssessmentAttempt>,
    private readonly aiService: AIService,
  ) {}

  async listConversations(userId: string, mode?: 'chat' | 'mentor') {
    const filter: any = { userId: new Types.ObjectId(userId) };
    if (mode) filter.mode = mode;
    return this.conversationModel.find(filter).sort({ updatedAt: -1 }).limit(50);
  }

  async createConversation(
    userId: string,
    title = 'New Conversation',
    mode: 'chat' | 'mentor' = 'chat',
    language = 'uz',
  ) {
    return this.conversationModel.create({
      userId: new Types.ObjectId(userId),
      title,
      mode,
      language,
    });
  }

  async getMessages(userId: string, conversationId: string) {
    const conv = await this.conversationModel.findOne({
      _id: new Types.ObjectId(conversationId),
      userId: new Types.ObjectId(userId),
    });
    if (!conv) throw new NotFoundException('Conversation not found');
    const messages = await this.messageModel
      .find({ conversationId: conv._id })
      .sort({ createdAt: 1 });
    return { conversation: conv, messages };
  }

  async sendMessage(userId: string, conversationId: string, content: string, language?: string) {
    const uid = new Types.ObjectId(userId);
    const conv = await this.conversationModel.findOne({
      _id: new Types.ObjectId(conversationId),
      userId: uid,
    });
    if (!conv) throw new NotFoundException('Conversation not found');

    const lang = language || conv.language || 'uz';
    const userMsg = await this.messageModel.create({
      conversationId: conv._id,
      userId: uid,
      role: 'user',
      content,
    });

    const [history, profile, completedLessons, recentAttempts] = await Promise.all([
      this.messageModel.find({ conversationId: conv._id }).sort({ createdAt: 1 }).limit(16),
      this.profileModel.findOne({ userId: uid }),
      this.progressModel.countDocuments({ userId: uid, status: 'completed' }),
      this.attemptModel.find({ userId: uid }).sort({ createdAt: -1 }).limit(5),
    ]);

    const weakTopics = Array.from(new Set(recentAttempts.flatMap((a) => a.weakTopics))).slice(0, 5);
    const avgScore =
      recentAttempts.length > 0
        ? Math.round(
            recentAttempts.reduce((s, a) => s + a.scorePercent, 0) / recentAttempts.length,
          )
        : 0;

    const studentContext = `Student Context:
- Selected Career: ${profile?.selectedCareer || 'Exploring'}
- Knowledge Level: ${profile?.knowledgeLevel || 'Beginner'}
- Interests: ${profile?.selectedInterests?.join(', ') || 'None yet'}
- Completed Lessons: ${completedLessons}
- Recent Avg Test Score: ${avgScore}%
- Weak Topics: ${weakTopics.join(', ') || 'None identified yet'}`;

    const systemPrompt =
      conv.mode === 'mentor'
        ? `You are the student's Personal AI Mentor on ZORVIX. Act as a supportive teacher and learning assistant. Use their context to recommend next steps, create personalized exercises, explain mistakes, and help with projects.\n${studentContext}`
        : `You are ZORVIX AI Assistant. Help with questions, code analysis, examples, project ideas, and study plans. Use the student's context when relevant.\n${studentContext}`;

    const chatMessages = history.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    const { content: replyText, tokensUsed, isMock } = await this.aiService.chatText(
      systemPrompt,
      chatMessages,
      lang,
    );

    const aiMsg = await this.messageModel.create({
      conversationId: conv._id,
      userId: uid,
      role: 'assistant',
      content: replyText,
      tokensUsed,
    });

    if (conv.messageCount === 0 && content.length > 3) {
      conv.title = content.slice(0, 48);
    }
    conv.messageCount += 2;
    conv.language = lang;
    await conv.save();

    return { userMessage: userMsg, assistantMessage: aiMsg, isMock };
  }

  async deleteConversation(userId: string, conversationId: string) {
    const conv = await this.conversationModel.findOneAndDelete({
      _id: new Types.ObjectId(conversationId),
      userId: new Types.ObjectId(userId),
    });
    if (!conv) throw new NotFoundException('Conversation not found');
    await this.messageModel.deleteMany({ conversationId: conv._id });
    return { message: 'Conversation deleted' };
  }
}
