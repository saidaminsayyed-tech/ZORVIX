import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { AssessmentsService } from './assessments.service';

describe('AssessmentsService lesson exams', () => {
  const userId = '507f1f77bcf86cd799439011';

  it('creates a five-question minimum exam from the lesson content', async () => {
    const lesson = {
      _id: new Types.ObjectId(),
      title: 'Equivalent fractions',
      subject: 'Mathematics',
      difficulty: 'Beginner',
      language: 'uz',
      objectives: ['Find an equivalent fraction'],
      theoreticalExplanation: 'Multiply the numerator and denominator by the same number.',
      practicalExamples: ['1/2 = 2/4'],
      codeExamples: [],
      interactiveExercises: [{ prompt: 'Find an equivalent fraction for 1/3.' }],
      summary: 'Equivalent fractions represent the same value.',
    };
    const lessonModel = { findOne: jest.fn().mockResolvedValue(lesson) };
    const assessmentModel = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(async (values) => ({
        _id: new Types.ObjectId(),
        ...values,
      })),
    };
    const questionModel = {
      insertMany: jest.fn().mockImplementation(async (questions) =>
        questions.map((question: any) => ({ ...question, _id: new Types.ObjectId() })),
      ),
    };
    const aiService = {
      chatJson: jest.fn(async (_system: string, _prompt: string, fallback: any) => ({
        data: fallback,
        isMock: true,
      })),
    };
    const service = new AssessmentsService(
      assessmentModel as any,
      questionModel as any,
      {} as any,
      lessonModel as any,
      {} as any,
      {} as any,
      aiService as any,
    );

    const result = await service.generateForLesson(userId, lesson._id.toString(), 2, 'uz');

    expect(result.questions).toHaveLength(5);
    expect(result.assessment.questionCount).toBe(5);
    expect(result.questions.every((question) => !('correctAnswer' in question))).toBe(true);
    expect(result.questions[0].prompt).toContain('dars qaysi mavzuni');
    expect(questionModel.insertMany).toHaveBeenCalledTimes(1);
  });

  it('does not expose another student’s assessment', async () => {
    const assessmentModel = { findOne: jest.fn().mockResolvedValue(null) };
    const service = new AssessmentsService(
      assessmentModel as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await expect(
      service.getAssessment(userId, new Types.ObjectId().toString()),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(assessmentModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ userId: expect.any(Types.ObjectId) }),
    );
  });
});
