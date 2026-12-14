import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { RedisService } from '../common/services/redis.service';

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private readonly openai: OpenAI | null = null;
  private readonly configured: boolean;
  private usageStats = { totalCalls: 0, totalTokens: 0, sttCalls: 0, ttsCalls: 0 };

  constructor(
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.configured = Boolean(apiKey && apiKey.trim().length > 10);
    if (this.configured) {
      this.openai = new OpenAI({ apiKey });
    } else {
      this.logger.warn('OPENAI_API_KEY not configured; using structured development AI mock.');
    }
  }

  isConfigured(): boolean {
    return this.configured;
  }

  async getUsageStats() {
    const cached = await this.redisService.get('skillmap:ai:usage');
    if (cached) {
      return { ...JSON.parse(cached), isMock: !this.configured };
    }
    return { ...this.usageStats, isMock: !this.configured };
  }

  private async trackUsage(tokens: number, kind: 'chat' | 'stt' | 'tts' = 'chat') {
    this.usageStats.totalCalls += 1;
    this.usageStats.totalTokens += tokens;
    if (kind === 'stt') this.usageStats.sttCalls += 1;
    if (kind === 'tts') this.usageStats.ttsCalls += 1;
    await this.redisService.set('skillmap:ai:usage', JSON.stringify(this.usageStats));
  }

  private languageLabel(lang: string): string {
    if (lang === 'ru') return 'Russian';
    if (lang === 'en') return 'English';
    return 'Uzbek (Latin script)';
  }

  async chatText(
    systemPrompt: string,
    messages: { role: 'user' | 'assistant'; content: string }[],
    language = 'uz',
  ): Promise<{ content: string; tokensUsed: number; isMock: boolean }> {
    const langInstruction = `Respond in ${this.languageLabel(language)}.`;
    if (this.openai) {
      try {
        const completion = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: `${systemPrompt}\n${langInstruction}` },
            ...messages,
          ],
          temperature: 0.7,
        });
        const content = completion.choices[0]?.message?.content || '';
        const tokensUsed = completion.usage?.total_tokens || 150;
        await this.trackUsage(tokensUsed, 'chat');
        return { content, tokensUsed, isMock: false };
      } catch (err: any) {
        this.logger.error(`OpenAI chatText error: ${err.message}`);
      }
    }

    const lastUserMsg = messages.filter((m) => m.role === 'user').pop()?.content || '';
    await this.trackUsage(120, 'chat');
    const normalizedMessage = lastUserMsg
      .toLocaleLowerCase()
      .trim()
      .replace(/[!.,?؟،\s]+$/g, '');
    const isGreeting = /^(salom|assalomu alaykum|assalom|hello|hi|hey|привет|здравствуйте)$/i.test(
      normalizedMessage,
    );

    if (isGreeting) {
      const greetingResponses: Record<string, string> = {
        uz: 'Va alaykum assalom! Sizga qanday yordam bera olaman?',
        ru: 'Здравствуйте! Чем я могу вам помочь?',
        en: 'Hello! How can I help you?',
      };
      return {
        content: greetingResponses[language] || greetingResponses.uz,
        tokensUsed: 20,
        isMock: true,
      };
    }

    const mockResponses: Record<string, string> = {
      uz: `Xabaringiz qabul qilindi: “${lastUserMsg.slice(0, 160)}”. Hozir AI demo rejimida, shu sababli mazmunli javob bera olmayapman. To‘liq javoblar uchun administrator backend sozlamalarida OpenAI API kalitini kiritishi kerak.`,
      ru: `Ваше сообщение получено: «${lastUserMsg.slice(0, 160)}». Сейчас AI работает в демо-режиме и не может дать содержательный ответ. Для полноценных ответов администратору нужно настроить ключ OpenAI API на backend.`,
      en: `I received your message: “${lastUserMsg.slice(0, 160)}”. The AI is currently in demo mode and cannot provide a meaningful answer. The administrator needs to configure an OpenAI API key on the backend for full responses.`,
    };
    return {
      content: mockResponses[language] || mockResponses.uz,
      tokensUsed: 120,
      isMock: true,
    };
  }

  async chatJson<T>(
    systemPrompt: string,
    userPrompt: string,
    fallback: T,
    language = 'uz',
  ): Promise<{ data: T; isMock: boolean }> {
    const langInstruction = `Respond with valid JSON only. All human-readable text must be in ${this.languageLabel(language)}.`;
    if (this.openai) {
      try {
        const completion = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: `${systemPrompt}\n${langInstruction}` },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.6,
        });
        const raw = completion.choices[0]?.message?.content || '{}';
        const tokensUsed = completion.usage?.total_tokens || 250;
        await this.trackUsage(tokensUsed, 'chat');
        return { data: JSON.parse(raw) as T, isMock: false };
      } catch (err: any) {
        this.logger.error(`OpenAI chatJson error: ${err.message}`);
      }
    }

    await this.trackUsage(100, 'chat');
    return { data: fallback, isMock: true };
  }

  async transcribeAudio(
    buffer: Buffer,
    filename = 'audio.webm',
    language = 'uz',
  ): Promise<{ text: string; isMock: boolean }> {
    if (this.openai) {
      const tmpPath = path.join(os.tmpdir(), `skillmap-stt-${Date.now()}-${filename}`);
      try {
        fs.writeFileSync(tmpPath, buffer);
        const transcription = await this.openai.audio.transcriptions.create({
          file: fs.createReadStream(tmpPath),
          model: 'whisper-1',
          language: language === 'uz' ? 'uz' : language === 'ru' ? 'ru' : 'en',
        });
        await this.trackUsage(80, 'stt');
        return { text: transcription.text, isMock: false };
      } catch (err: any) {
        this.logger.error(`OpenAI STT error: ${err.message}`);
      } finally {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      }
    }

    await this.trackUsage(50, 'stt');
    return {
      text: 'This is a development Speech-to-Text transcript because OPENAI_API_KEY is not configured.',
      isMock: true,
    };
  }

  async synthesizeSpeech(
    text: string,
    language = 'uz',
  ): Promise<{ audioBase64: string; mimeType: string; isMock: boolean }> {
    if (this.openai) {
      try {
        const mp3 = await this.openai.audio.speech.create({
          model: 'gpt-4o-mini-tts',
          voice: 'onyx',
          input: text.slice(0, 4000),
          instructions: `Speak in ${this.languageLabel(language)} with a calm, clear, measured male voice. Pronounce words naturally and clearly.`,
        });
        const buffer = Buffer.from(await mp3.arrayBuffer());
        await this.trackUsage(60, 'tts');
        return {
          audioBase64: buffer.toString('base64'),
          mimeType: 'audio/mpeg',
          isMock: false,
        };
      } catch (err: any) {
        this.logger.error(`OpenAI TTS error: ${err.message}`);
      }
    }

    await this.trackUsage(30, 'tts');
    return {
      audioBase64: '',
      mimeType: 'audio/mpeg',
      isMock: true,
    };
  }
}
