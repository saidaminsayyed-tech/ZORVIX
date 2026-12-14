import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { VoiceInterview } from './schemas/voice-interview.schema';
import { InterviewMessage } from './schemas/interview-message.schema';
import { AIService } from '../ai/ai.service';
import { StudentsService } from '../students/students.service';
import { KnowledgeLevel } from '../common/enums/skillmap.enums';

@Injectable()
export class VoiceInterviewService {
  constructor(
    @InjectModel(VoiceInterview.name) private readonly interviewModel: Model<VoiceInterview>,
    @InjectModel(InterviewMessage.name) private readonly msgModel: Model<InterviewMessage>,
    private readonly aiService: AIService,
    private readonly studentsService: StudentsService,
  ) {}

  async startInterview(
    userId: string,
    subject: string,
    difficulty: KnowledgeLevel = KnowledgeLevel.BEGINNER,
    language = 'uz',
  ) {
    const uid = new Types.ObjectId(userId);
    const interview = await this.interviewModel.create({
      userId: uid,
      subject,
      difficulty,
      language,
      status: 'active',
      questionCount: 1,
    });

    const fallbackQuestion =
      language === 'uz'
        ? `Assalomu alaykum! Bugun "${subject}" bo'yicha ${difficulty} darajada suhbat o'tkazamiz. Birinchi savol: "${subject}" sohasidagi asosiy tushunchalar va nima uchun bu yo'nalish sizni qiziqtirishi haqida qisqacha gapirib bering.`
        : language === 'ru'
          ? `Здравствуйте! Сегодня проведём интервью по теме «${subject}» на уровне ${difficulty}. Первый вопрос: расскажите кратко об основных концепциях ${subject} и почему это направление вам интересно.`
          : `Hello! Today we are conducting a ${difficulty}-level voice interview on "${subject}". First question: Briefly explain the core concepts of ${subject} and what excites you about it.`;

    const { content: questionText } = await this.aiService.chatText(
      `You are conducting an encouraging, objective voice interview on "${subject}" at ${difficulty} level. Ask one clear opening question. Never judge personality or accent.`,
      [{ role: 'user', content: `Start the interview on ${subject}.` }],
      language,
    );

    const finalQuestion = questionText.includes('[Dev AI Mock]') ? fallbackQuestion : questionText;
    const tts = await this.aiService.synthesizeSpeech(finalQuestion, language);

    const firstMsg = await this.msgModel.create({
      interviewId: interview._id,
      userId: uid,
      sender: 'ai',
      text: finalQuestion,
    });

    return {
      interview,
      firstMessage: firstMsg,
      tts,
    };
  }

  async submitAnswer(
    userId: string,
    interviewId: string,
    textAnswer?: string,
    audioFile?: Express.Multer.File,
  ) {
    const uid = new Types.ObjectId(userId);
    const interview = await this.interviewModel.findOne({
      _id: new Types.ObjectId(interviewId),
      userId: uid,
    });
    if (!interview) throw new NotFoundException('Interview not found');

    let transcript = (textAnswer || '').trim();
    if (audioFile) {
      const stt = await this.aiService.transcribeAudio(
        audioFile.buffer,
        audioFile.originalname,
        interview.language,
      );
      if (!transcript) transcript = stt.text;
    }
    if (!transcript) {
      transcript = 'No response provided.';
    }

    const history = await this.msgModel
      .find({ interviewId: interview._id })
      .sort({ createdAt: 1 })
      .limit(12);

    const lastAiQuestion = [...history].reverse().find((m) => m.sender === 'ai')?.text || '';

    const fallbackAnalysis = {
      turnScore: transcript.length > 35 ? 82 : 60,
      analysisFeedback:
        'Clear attempt. Try adding a concrete example to strengthen your explanation.',
      nextQuestion: `Thank you! Building on your answer, how would you apply "${interview.subject}" to solve a practical real-world challenge?`,
    };

    const prompt = `Evaluate the student's answer objectively (correctness, topic understanding, relevance, clarity, vocabulary). Do NOT judge personality or accent.
Subject: ${interview.subject} (${interview.difficulty})
Question asked: ${lastAiQuestion}
Student answer: ${transcript}
Return JSON: { turnScore: number (0-100), analysisFeedback: string, nextQuestion: string }`;

    const { data } = await this.aiService.chatJson(
      'You are ZORVIX Voice Interviewer. Provide constructive feedback and a follow-up question.',
      prompt,
      fallbackAnalysis,
      interview.language,
    );

    const studentMsg = await this.msgModel.create({
      interviewId: interview._id,
      userId: uid,
      sender: 'student',
      text: transcript,
      analysisFeedback: data.analysisFeedback,
      turnScore: data.turnScore,
    });

    const aiMsg = await this.msgModel.create({
      interviewId: interview._id,
      userId: uid,
      sender: 'ai',
      text: data.nextQuestion,
    });

    interview.questionCount += 1;
    interview.status = 'active';
    await interview.save();

    const tts = await this.aiService.synthesizeSpeech(data.nextQuestion, interview.language);

    return {
      studentMessage: studentMsg,
      aiMessage: aiMsg,
      tts,
    };
  }

  async pauseInterview(userId: string, interviewId: string) {
    const interview = await this.interviewModel.findOneAndUpdate(
      { _id: new Types.ObjectId(interviewId), userId: new Types.ObjectId(userId) },
      { $set: { status: 'paused' } },
      { new: true },
    );
    if (!interview) throw new NotFoundException('Interview not found');
    return interview;
  }

  async endInterview(userId: string, interviewId: string) {
    const uid = new Types.ObjectId(userId);
    const interview = await this.interviewModel.findOne({
      _id: new Types.ObjectId(interviewId),
      userId: uid,
    });
    if (!interview) throw new NotFoundException('Interview not found');

    const messages = await this.msgModel.find({ interviewId: interview._id }).sort({ createdAt: 1 });
    const studentMsgs = messages.filter((m) => m.sender === 'student');
    const previousInterviews = await this.interviewModel
      .find({ userId: uid, status: 'completed', _id: { $ne: interview._id } })
      .sort({ createdAt: -1 })
      .limit(1);

    const avgScore =
      studentMsgs.length > 0
        ? Math.round(studentMsgs.reduce((s, m) => s + (m.turnScore || 70), 0) / studentMsgs.length)
        : 0;
    const correctAnswers = studentMsgs.filter((m) => (m.turnScore || 0) >= 70).length;
    const incompleteAnswers = studentMsgs.length - correctAnswers;
    const prevScore = previousInterviews[0]?.report?.overallScore;
    const previousComparison =
      prevScore !== undefined
        ? `Previous interview: ${prevScore}%, Current: ${avgScore}% (${avgScore >= prevScore ? '+' : ''}${avgScore - prevScore}%).`
        : 'This is your first completed interview benchmark.';

    const fallbackReport = {
      overallScore: avgScore,
      correctAnswers,
      incompleteAnswers,
      strongSkills: ['Communication Clarity', interview.subject],
      weakTopics: incompleteAnswers > 0 ? ['Deep Technical Examples'] : [],
      improvementRecommendations: [
        'Use concrete real-world examples when explaining concepts.',
        'Structure answers into definition, example, and outcome.',
      ],
      previousComparison,
      recommendedNextLevel:
        avgScore >= 85 ? KnowledgeLevel.ADVANCED : avgScore >= 65 ? KnowledgeLevel.INTERMEDIATE : KnowledgeLevel.ELEMENTARY,
      criteriaBreakdown: {
        correctness: avgScore,
        understanding: Math.min(100, avgScore + 4),
        relevance: Math.min(100, avgScore + 5),
        clarity: Math.min(100, avgScore + 2),
        vocabulary: avgScore,
      },
    };

    interview.status = 'completed';
    interview.report = fallbackReport;
    await interview.save();

    await this.studentsService.addXp(userId, 60);
    await this.studentsService.recordSkillProgress(userId, 'Communication', 7, 25);

    return { interview, messages };
  }

  async getHistory(userId: string) {
    return this.interviewModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(30);
  }

  async getDetails(userId: string, interviewId: string) {
    const interview = await this.interviewModel.findOne({
      _id: new Types.ObjectId(interviewId),
      userId: new Types.ObjectId(userId),
    });
    if (!interview) throw new NotFoundException('Interview not found');
    const messages = await this.msgModel.find({ interviewId: interview._id }).sort({ createdAt: 1 });
    return { interview, messages };
  }

  async deleteAudioPrivacy(userId: string, interviewId: string) {
    const interview = await this.interviewModel.findOneAndUpdate(
      { _id: new Types.ObjectId(interviewId), userId: new Types.ObjectId(userId) },
      { $set: { audioDeleted: true } },
      { new: true },
    );
    if (!interview) throw new NotFoundException('Interview not found');
    await this.msgModel.updateMany(
      { interviewId: interview._id },
      { $set: { audioUrl: '' } },
    );
    return { message: 'Voice recordings removed for privacy', interview };
  }
}
