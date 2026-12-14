import { ConfigService } from '@nestjs/config';
import { AIService } from './ai.service';
import { RedisService } from '../common/services/redis.service';

describe('AIService (Unit)', () => {
  let aiService: AIService;

  beforeEach(() => {
    const mockConfig = {
      get: () => undefined,
    } as unknown as ConfigService;
    const redisService = new RedisService(mockConfig);
    aiService = new AIService(mockConfig, redisService);
  });

  it('reports mock mode when OPENAI_API_KEY is not set', () => {
    expect(aiService.isConfigured()).toBe(false);
  });

  it('returns structured fallback JSON and tracks usage', async () => {
    const fallback = { items: ['HTML', 'CSS'] };
    const result = await aiService.chatJson('system', 'prompt', fallback, 'uz');
    expect(result.isMock).toBe(true);
    expect(result.data).toEqual(fallback);

    const stats = await aiService.getUsageStats();
    expect(stats.totalCalls).toBe(1);
    expect(stats.isMock).toBe(true);
  });

  it('returns language-aware mock chat response in uz/ru/en', async () => {
    const uz = await aiService.chatText('sys', [{ role: 'user', content: 'React nima?' }], 'uz');
    const ru = await aiService.chatText('sys', [{ role: 'user', content: 'Что такое React?' }], 'ru');
    const en = await aiService.chatText('sys', [{ role: 'user', content: 'What is React?' }], 'en');
    expect(uz.content).toContain('AI demo rejimida');
    expect(ru.content).toContain('демо-режиме');
    expect(en.content).toContain('demo mode');
  });

  it('responds naturally to a greeting instead of returning generic mock guidance', async () => {
    const result = await aiService.chatText(
      'sys',
      [{ role: 'user', content: 'Salom!' }],
      'uz',
    );

    expect(result.content).toBe('Va alaykum assalom! Sizga qanday yordam bera olaman?');
    expect(result.isMock).toBe(true);
  });
});
