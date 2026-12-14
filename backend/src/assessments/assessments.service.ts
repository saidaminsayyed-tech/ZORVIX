import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Assessment } from './schemas/assessment.schema';
import { Question } from './schemas/question.schema';
import { AssessmentAttempt } from './schemas/assessment-attempt.schema';
import { Lesson } from '../lessons/schemas/lesson.schema';
import { LearningModule as LearningModuleDoc } from '../learning/schemas/learning-module.schema';
import { StudentsService } from '../students/students.service';
import { AIService } from '../ai/ai.service';

@Injectable()
export class AssessmentsService {
  constructor(
    @InjectModel(Assessment.name) private readonly assessmentModel: Model<Assessment>,
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    @InjectModel(AssessmentAttempt.name) private readonly attemptModel: Model<AssessmentAttempt>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<Lesson>,
    @InjectModel(LearningModuleDoc.name) private readonly moduleModel: Model<LearningModuleDoc>,
    private readonly studentsService: StudentsService,
    private readonly aiService: AIService,
  ) {}

  async generateForLesson(userId: string, lessonId: string, count = 6, language?: string) {
    const uid = new Types.ObjectId(userId);
    const lesson = await this.lessonModel.findOne({ _id: new Types.ObjectId(lessonId), userId: uid });
    if (!lesson) throw new NotFoundException('Lesson not found');

    const questionCount = Math.min(15, Math.max(5, count));
    const lang = language || lesson.language || 'uz';
    const existingAssessment = await this.assessmentModel.findOne({
      lessonId: lesson._id,
      userId: uid,
    });
    if (existingAssessment) {
      const existingQuestions = await this.questionModel.find({
        assessmentId: existingAssessment._id,
      });
      return {
        assessment: existingAssessment,
        questions: existingQuestions.map((q) => ({
          _id: q._id,
          type: q.type,
          prompt: q.prompt,
          codeSnippet: q.codeSnippet,
          options: q.options,
          topicTag: q.topicTag,
        })),
        isMock: !this.aiService.isConfigured(),
      };
    }

    const fallbackQuestions = this.buildFallbackQuestions(lesson, questionCount, lang);
    const prompt = `Generate ${questionCount} test questions STRICTLY based on the content taught in this lesson.
DO NOT ask about any topic not present in the lesson content below.
Lesson Title: ${lesson.title}
Subject: ${lesson.subject}
Objectives: ${lesson.objectives.join('; ')}
Explanation: ${lesson.theoreticalExplanation.slice(0, 1500)}
Practical Examples: ${lesson.practicalExamples.join('; ')}
Code Examples: ${lesson.codeExamples.map((c) => c.code).join('\n').slice(0, 600)}

Include a mix of types: "multiple_choice", "true_false", "code_output", "error_identification", "practical".
Return JSON: { questions: [{ type, prompt, codeSnippet, options: string[], correctAnswer: string, explanation: string, topicTag: string }] }`;

    const { data, isMock } = await this.aiService.chatJson(
      'You are ZORVIX Assessment Engine. Only test concepts explicitly taught in the provided lesson.',
      prompt,
      { questions: fallbackQuestions },
      lang,
    );

    const validGeneratedQuestions = Array.isArray(data.questions)
      ? data.questions.filter(
          (question) =>
            typeof question.prompt === 'string' &&
            question.prompt.trim() &&
            typeof question.correctAnswer === 'string' &&
            question.correctAnswer.trim() &&
            typeof question.explanation === 'string' &&
            question.explanation.trim(),
        )
      : [];
    const questionsToSave = (
      validGeneratedQuestions.length >= 5 ? validGeneratedQuestions : fallbackQuestions
    ).slice(0, questionCount);

    const assessment = await this.assessmentModel.create({
      lessonId: lesson._id,
      userId: uid,
      title: `${lesson.title} — Assessment`,
      subject: lesson.subject,
      passingScore: 70,
      questionCount: questionsToSave.length,
      language: lang,
    });

    const createdQuestions = await this.questionModel.insertMany(
      questionsToSave.map((q) => {
        const validTypes = [
          'multiple_choice',
          'true_false',
          'code_output',
          'error_identification',
          'practical',
        ];
        return {
          assessmentId: assessment._id,
          type: validTypes.includes(q.type) ? q.type : 'multiple_choice',
          prompt: q.prompt.trim(),
          codeSnippet: typeof q.codeSnippet === 'string' ? q.codeSnippet : '',
          options: Array.isArray(q.options)
            ? q.options.filter((option) => typeof option === 'string')
            : [],
          correctAnswer: q.correctAnswer.trim(),
          explanation: q.explanation.trim(),
          topicTag: typeof q.topicTag === 'string' ? q.topicTag : lesson.title,
        };
      }),
    );

    return {
      assessment,
      questions: createdQuestions.map((q) => ({
        _id: q._id,
        type: q.type,
        prompt: q.prompt,
        codeSnippet: q.codeSnippet,
        options: q.options,
        topicTag: q.topicTag,
      })),
      isMock,
    };
  }

  private buildFallbackQuestions(lesson: Lesson, count: number, language = 'en') {
    const isUzbek = language === 'uz';
    const isRussian = language === 'ru';
    const labels = isUzbek
      ? {
          topic: 'Bu dars qaysi mavzuni o‘rgatadi?',
          objective: 'Darsdagi maqsadlardan qaysi biri to‘g‘ri?',
          example: 'Darsda keltirilgan amaliy misol qaysi?',
          exercise: 'Darsdagi mashqda nimani bajarish kerak?',
          summary: 'To‘g‘ri yoki noto‘g‘ri: quyidagi xulosa ushbu dars mazmunini ifodalaydi.',
          correct: 'Dars mazmuniga mos',
          unrelated: 'Darsda berilmagan, aloqasiz tushuncha',
        }
      : isRussian
        ? {
            topic: 'Какую тему изучает этот урок?',
            objective: 'Какая цель указана в уроке?',
            example: 'Какой практический пример приведён в уроке?',
            exercise: 'Что нужно выполнить в упражнении урока?',
            summary: 'Верно или неверно: это резюме отражает содержание урока.',
            correct: 'Соответствует содержанию урока',
            unrelated: 'Не связанное с уроком понятие',
          }
        : {
            topic: 'Which topic does this lesson teach?',
            objective: 'Which learning objective is stated in the lesson?',
            example: 'Which practical example appears in this lesson?',
            exercise: 'What should you do in the lesson exercise?',
            summary: 'True or False: this statement summarizes the lesson content.',
            correct: 'Matches the lesson content',
            unrelated: 'An unrelated concept not taught in this lesson',
          };
    const trueOption = isUzbek ? 'To‘g‘ri' : isRussian ? 'Верно' : 'True';
    const falseOption = isUzbek ? 'Noto‘g‘ri' : isRussian ? 'Неверно' : 'False';
    const objective = lesson.objectives[0] || `Understand ${lesson.title}`;
    const example = lesson.practicalExamples[0] || lesson.summary || lesson.title;
    const exercise = lesson.interactiveExercises[0]?.prompt || lesson.summary || lesson.title;
    const summary = lesson.summary || lesson.theoreticalExplanation.slice(0, 180) || lesson.title;
    const base = [
      {
        type: 'multiple_choice',
        prompt: labels.topic,
        codeSnippet: '',
        options: [
          lesson.title,
          `${lesson.subject} — ${labels.unrelated}`,
          `${lesson.title} — ${labels.unrelated}`,
          labels.unrelated,
        ],
        correctAnswer: lesson.title,
        explanation: `${labels.correct}: ${lesson.title}.`,
        topicTag: lesson.title,
      },
      {
        type: 'multiple_choice',
        prompt: labels.objective,
        codeSnippet: '',
        options: [objective, labels.unrelated, `${lesson.subject} ${labels.unrelated}`, lesson.title],
        correctAnswer: objective,
        explanation: `${labels.correct}: ${objective}.`,
        topicTag: lesson.title,
      },
      {
        type: 'multiple_choice',
        prompt: labels.example,
        codeSnippet: '',
        options: [example, labels.unrelated, `${lesson.subject}: ${labels.unrelated}`, lesson.title],
        correctAnswer: example,
        explanation: `${labels.correct}: ${example}.`,
        topicTag: lesson.title,
      },
      {
        type: 'multiple_choice',
        prompt: labels.exercise,
        codeSnippet: '',
        options: [exercise, labels.unrelated, `${lesson.title}: ${labels.unrelated}`, lesson.subject],
        correctAnswer: exercise,
        explanation: `${labels.correct}: ${exercise}.`,
        topicTag: lesson.title,
      },
      {
        type: 'true_false',
        prompt: `${labels.summary} “${summary}”`,
        codeSnippet: '',
        options: [trueOption, falseOption],
        correctAnswer: trueOption,
        explanation: `${labels.correct}: ${summary}.`,
        topicTag: lesson.title,
      },
      {
        type: 'multiple_choice',
        prompt: `${labels.objective} (${lesson.difficulty})`,
        codeSnippet: '',
        options: [objective, example, exercise, labels.unrelated],
        correctAnswer: objective,
        explanation: `${labels.correct}: ${objective}.`,
        topicTag: lesson.title,
      },
    ];
    const baseQuestionCount = base.length;
    while (base.length < count) {
      const source = base[base.length % baseQuestionCount];
      base.push({ ...source, prompt: `${source.prompt} (${base.length + 1})` });
    }
    return base.slice(0, count);
  }

  async submitAttempt(userId: string, assessmentId: string, answers: Record<string, string>) {
    const uid = new Types.ObjectId(userId);
    const assessment = await this.assessmentModel.findOne({ _id: assessmentId, userId: uid });
    if (!assessment) throw new NotFoundException('Assessment not found');

    const questions = await this.questionModel.find({ assessmentId: assessment._id });
    if (questions.length === 0) throw new BadRequestException('Assessment has no questions');

    let correctCount = 0;
    const weakTopicsSet = new Set<string>();
    const detailedResults = questions.map((q) => {
      const userAnswer = (answers[q._id.toString()] || '').trim();
      const isCorrect = userAnswer.toLowerCase() === q.correctAnswer.trim().toLowerCase();
      if (isCorrect) {
        correctCount += 1;
      } else if (q.topicTag) {
        weakTopicsSet.add(q.topicTag);
      }
      return {
        questionId: q._id.toString(),
        prompt: q.prompt,
        userAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
        topicTag: q.topicTag,
      };
    });

    const scorePercent = Math.round((correctCount / questions.length) * 100);
    const tier: 'good' | 'average' | 'low' =
      scorePercent >= 80 ? 'good' : scorePercent >= 50 ? 'average' : 'low';
    const weakTopics = Array.from(weakTopicsSet);

    let recommendation = '';
    let unlockedNextLessonId: string | null = null;
    const currentLesson = assessment.lessonId
      ? await this.lessonModel.findOne({ _id: assessment.lessonId, userId: uid })
      : null;
    const isEnglishOrMathematics = /\benglish\b|\bmath/i.test(
      currentLesson?.subject || assessment.subject,
    );

    if (tier === 'good') {
      recommendation = isEnglishOrMathematics
        ? 'Great job! This exam is optional; your next English or Mathematics lesson is available without it.'
        : 'Great job! You mastered this lesson and unlocked the next lesson.';
      await this.studentsService.addXp(userId, 75);
      await this.studentsService.recordSkillProgress(userId, 'Analytical Thinking', 8, 30);

      if (!isEnglishOrMathematics && currentLesson) {
        if (currentLesson?.learningPathId) {
          const nextLesson = await this.lessonModel.findOne({
            learningPathId: currentLesson.learningPathId,
            order: currentLesson.order + 1,
          });
          if (nextLesson) {
            nextLesson.isUnlocked = true;
            await nextLesson.save();
            unlockedNextLessonId = nextLesson._id.toString();
            if (nextLesson.moduleId) {
              await this.moduleModel.findByIdAndUpdate(nextLesson.moduleId, {
                $set: { isUnlocked: true },
              });
            }
          }
        }
      }
    } else if (tier === 'average') {
      recommendation = `Good effort (${scorePercent}%). Review these weak topics with additional exercises: ${weakTopics.join(', ') || 'core concepts'}.`;
      await this.studentsService.addXp(userId, 30);
    } else {
      recommendation = `Score ${scorePercent}%. Let's re-explain the difficult topics (${weakTopics.join(', ') || 'foundations'}) and generate a fresh practice test.`;
      await this.studentsService.addXp(userId, 15);
    }

    const attempt = await this.attemptModel.create({
      userId: uid,
      assessmentId: assessment._id,
      lessonId: assessment.lessonId,
      scorePercent,
      correctCount,
      totalQuestions: questions.length,
      tier,
      weakTopics,
      answers,
      detailedResults,
      recommendation,
    });

    return {
      attempt,
      unlockedNextLessonId,
    };
  }

  async getHistory(userId: string) {
    return this.attemptModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(50);
  }

  async getMyAssessments(userId: string, lessonId?: string) {
    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (lessonId) filter.lessonId = new Types.ObjectId(lessonId);
    return this.assessmentModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .select('_id lessonId title subject passingScore questionCount language createdAt');
  }

  async getAssessment(userId: string, assessmentId: string) {
    const assessment = await this.assessmentModel.findOne({
      _id: assessmentId,
      userId: new Types.ObjectId(userId),
    });
    if (!assessment) throw new NotFoundException('Assessment not found');
    const questions = await this.questionModel.find({ assessmentId: assessment._id });
    return {
      assessment,
      questions: questions.map((q) => ({
        _id: q._id,
        type: q.type,
        prompt: q.prompt,
        codeSnippet: q.codeSnippet,
        options: q.options,
        topicTag: q.topicTag,
      })),
    };
  }
}
