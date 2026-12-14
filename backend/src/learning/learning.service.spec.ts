import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { KnowledgeLevel } from '../common/enums/skillmap.enums';
import { LearningService } from './learning.service';

describe('LearningService subject learning', () => {
  const userId = '507f1f77bcf86cd799439011';

  const createService = (progress: any = null, subjectFindOne?: jest.Mock) => {
    const subjectProgressModel = {
      findOne: subjectFindOne || jest.fn().mockResolvedValue(progress),
      create: jest.fn().mockImplementation(async (values) => {
        Object.assign(progress, values);
        return progress;
      }),
    };
    const aiService = {
      chatJson: jest.fn(async (_system: string, _prompt: string, fallback: unknown) => ({
        data: fallback,
        isMock: true,
      })),
    };
    const service = new LearningService(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      subjectProgressModel as any,
      {} as any,
      aiService as any,
      {} as any,
    );
    return { service, progress, subjectProgressModel, aiService };
  };

  it('adapts the next placement question and never exposes its answer', async () => {
    const progress: any = {
      placementStatus: 'not_started',
      placementAnswers: [],
      placementQuestions: [],
      placementIndex: 0,
      adaptiveDifficulty: 0,
      currentQuestionId: '',
      save: jest.fn().mockResolvedValue(undefined),
    };
    const { service } = createService(progress);

    const first = await service.startPlacement(userId, 'English');
    if (!first.question) throw new Error('Expected the first placement question');
    expect(first.question.difficulty).toBe(KnowledgeLevel.BEGINNER);
    expect(first.question).not.toHaveProperty('correctAnswer');

    const firstQuestion = progress.placementQuestions.find(
      (question: any) => question.id === first.question.id,
    );
    const next = await service.answerPlacement(
      userId,
      'English',
      firstQuestion.id,
      firstQuestion.correctAnswer,
    );

    expect(next.answeredCount).toBe(1);
    if (!next.question) throw new Error('Expected the adaptive follow-up question');
    expect(next.question.difficulty).toBe(KnowledgeLevel.ELEMENTARY);
    expect(next.question).not.toHaveProperty('correctAnswer');
  });

  it('saves the manually selected English level and completes its placement', async () => {
    const progress: any = {
      placementStatus: 'not_started',
      placementQuestions: [{ id: 'old-question' }],
      placementAnswers: [{ questionId: 'old-question' }],
      strengths: ['Old strength'],
      weakTopics: ['Old topic'],
      save: jest.fn().mockResolvedValue(undefined),
    };
    const { service } = createService(progress);

    const result = await service.selectEnglishLevel(
      userId,
      KnowledgeLevel.INTERMEDIATE,
      'uz',
    );

    expect(result.status).toBe('completed');
    expect(result.result.level).toBe(KnowledgeLevel.INTERMEDIATE);
    expect(result.result.summary).toContain('ingliz tili darajasini');
    expect(progress.placementQuestions).toEqual([]);
    expect(progress.placementAnswers).toEqual([]);
    expect(progress.strengths).toEqual([]);
    expect(progress.weakTopics).toEqual([]);
    expect(progress.save).toHaveBeenCalledTimes(1);
  });

  it('stores the final level, strengths, and weak topics after the adaptive assessment', async () => {
    const progress: any = {
      placementStatus: 'not_started',
      placementAnswers: [],
      placementQuestions: [],
      placementIndex: 0,
      adaptiveDifficulty: 0,
      currentQuestionId: '',
      save: jest.fn().mockResolvedValue(undefined),
    };
    const { service } = createService(progress);
    let response: any = await service.startPlacement(userId, 'Mathematics');

    while (response.status === 'in_progress') {
      const question = progress.placementQuestions.find(
        (item: any) => item.id === response.question.id,
      );
      response = await service.answerPlacement(
        userId,
        'Mathematics',
        question.id,
        question.correctAnswer,
        'en',
      );
    }

    expect(response.status).toBe('completed');
    expect([KnowledgeLevel.BEGINNER, KnowledgeLevel.ELEMENTARY, KnowledgeLevel.INTERMEDIATE, KnowledgeLevel.ADVANCED])
      .toContain(response.result.level);
    expect(progress.placementAnswers.length).toBe(response.answeredCount);
    expect(progress.placementAnswers.length).toBeLessThanOrEqual(8);
    expect(progress.strengths.length).toBeGreaterThan(0);
    expect(progress.assessmentSummary).toContain(response.result.level);
  });

  it('does not generate a lesson before the requested subject level is selected', async () => {
    const findOne = jest.fn().mockResolvedValue(null);
    const { service } = createService(null, findOne);

    await expect(
      service.generateSubjectLesson(userId, 'English', '', 'en'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does not create a learning path before its subject level is selected', async () => {
    const findOne = jest.fn().mockResolvedValue(null);
    const { service } = createService(null, findOne);

    await expect(
      service.createPersonalizedPath(userId, {
        subject: 'English',
        learningGoal: 'Improve communication',
        knowledgeLevel: KnowledgeLevel.BEGINNER,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findOne).toHaveBeenCalledTimes(1);
  });

  it('rejects learning paths for unsupported subjects', async () => {
    const { service, subjectProgressModel } = createService();

    await expect(
      service.createPersonalizedPath(userId, {
        subject: 'Physics',
        learningGoal: 'Learn physics',
        knowledgeLevel: KnowledgeLevel.BEGINNER,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(subjectProgressModel.findOne).not.toHaveBeenCalled();
  });

  it('keeps lessons available when the optional exam cannot be generated', async () => {
    const path = { _id: new Types.ObjectId() };
    const emptyQuery = () => ({
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
    });
    const subjectProgressModel = {
      findOne: jest.fn(async (filter: { subject: string }) =>
        filter.subject === 'English'
          ? {
              placementStatus: 'completed',
              level: KnowledgeLevel.INTERMEDIATE,
              strengths: ['Grammar'],
              weakTopics: [],
              assessmentSummary: 'Intermediate placement level',
            }
          : null,
      ),
    };
    const lessonModel = {
      find: jest.fn().mockImplementation(emptyQuery),
      countDocuments: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockImplementation(async (values) => ({
        ...values,
        _id: new Types.ObjectId(),
      })),
    };
    const moduleModel = {
      create: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
    };
    const aiService = {
      chatJson: jest.fn(async (_system: string, _prompt: string, fallback: unknown) => ({
        data: fallback,
        isMock: true,
      })),
    };
    const assessmentsService = {
      generateForLesson: jest.fn().mockRejectedValue(new Error('Exam storage unavailable')),
    };
    const service = new LearningService(
      { findOne: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue(path) } as any,
      moduleModel as any,
      lessonModel as any,
      {} as any,
      subjectProgressModel as any,
      { find: jest.fn().mockImplementation(emptyQuery) } as any,
      aiService as any,
      assessmentsService as any,
    );

    const result = await service.generateSubjectLesson(userId, 'English', 'speaking', 'en');
    expect(result.lesson.title).toBeTruthy();
    expect(result.exam).toBeNull();
    expect(result.examError).toBe(true);
    expect(assessmentsService.generateForLesson).toHaveBeenCalledTimes(1);
    expect(subjectProgressModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ subject: 'English' }),
    );
  });
});
