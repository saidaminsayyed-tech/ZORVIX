import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Lesson } from './schemas/lesson.schema';
import { LessonProgress } from './schemas/lesson-progress.schema';
import { LearningPath } from '../learning/schemas/learning-path.schema';
import { LearningModule as LearningModuleEntity } from '../learning/schemas/learning-module.schema';
import { StudentsService } from '../students/students.service';
import { AIService } from '../ai/ai.service';
import {
  LEARNING_SUBJECTS,
  SubjectLearningProgress,
} from '../learning/schemas/subject-learning-progress.schema';

@Injectable()
export class LessonsService {
  constructor(
    @InjectModel(Lesson.name) private readonly lessonModel: Model<Lesson>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgress>,
    @InjectModel(LearningPath.name) private readonly pathModel: Model<LearningPath>,
    @InjectModel(LearningModuleEntity.name)
    private readonly moduleModel: Model<LearningModuleEntity>,
    @InjectModel(SubjectLearningProgress.name)
    private readonly subjectProgressModel: Model<SubjectLearningProgress>,
    private readonly studentsService: StudentsService,
    private readonly aiService: AIService,
  ) {}

  private async ensureSubjectLevelSelected(userId: string, subject: string) {
    if (!LEARNING_SUBJECTS.some((supportedSubject) => supportedSubject === subject)) {
      throw new NotFoundException('Lesson not found');
    }
    const uid = new Types.ObjectId(userId);
    const placement = await this.subjectProgressModel.findOne({
      userId: uid,
      subject,
    });
    if (placement?.placementStatus !== 'completed') {
      throw new BadRequestException(
        `Complete the ${subject} level selection before the first lesson`,
      );
    }
  }

  async getUserLessons(userId: string) {
    const uid = new Types.ObjectId(userId);
    const [lessons, progresses] = await Promise.all([
      this.lessonModel
        .find({ userId: uid, subject: { $in: LEARNING_SUBJECTS } })
        .sort({ order: 1, createdAt: -1 }),
      this.progressModel.find({ userId: uid }),
    ]);
    const progMap = new Map(progresses.map((p) => [p.lessonId.toString(), p]));
    return lessons.map((l) => ({
      ...l.toObject(),
      progress: progMap.get(l._id.toString()) || { status: 'not_started', timeSpentMinutes: 0 },
    }));
  }

  async getLessonWithContent(userId: string, lessonId: string, language?: string) {
    const lesson = await this.lessonModel.findOne({
      _id: new Types.ObjectId(lessonId),
      userId: new Types.ObjectId(userId),
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    await this.ensureSubjectLevelSelected(userId, lesson.subject);

    const lang = language || lesson.language || 'uz';
    if (!lesson.theoreticalExplanation) {
      const fallback = this.buildLessonFallback(lesson.subject, lesson.title, lesson.difficulty, lang);
      const prompt = `Teach the exact lesson "${lesson.title}" for subject "${lesson.subject}" at "${lesson.difficulty}" level.
Use simple, clear language adapted to ${lesson.difficulty} students.
Return JSON:
{
  "objectives": string[],
  "theoreticalExplanation": string (rich multi-paragraph explanation),
  "practicalExamples": string[],
  "codeExamples": [{ "language": string, "code": string, "explanation": string }],
  "interactiveExercises": [{ "prompt": string, "hint": string, "expectedOutcome": string }],
  "qaItems": [{ "question": string, "answer": string }],
  "summary": string,
  "additionalResources": [{ "title": string, "url": string }]
}`;
      const { data, isMock } = await this.aiService.chatJson(
        'You are an expert ZORVIX AI Teacher. Never generate generic filler; teach the exact subject deeply.',
        prompt,
        fallback,
        lang,
      );

      lesson.objectives = data.objectives?.length ? data.objectives : fallback.objectives;
      lesson.theoreticalExplanation = data.theoreticalExplanation || fallback.theoreticalExplanation;
      lesson.practicalExamples = data.practicalExamples || fallback.practicalExamples;
      lesson.codeExamples = data.codeExamples || fallback.codeExamples;
      lesson.interactiveExercises = data.interactiveExercises || fallback.interactiveExercises;
      lesson.qaItems = data.qaItems || fallback.qaItems;
      lesson.summary = data.summary || fallback.summary;
      lesson.additionalResources = data.additionalResources || fallback.additionalResources;
      lesson.generationMode = isMock ? 'fallback' : 'ai';
      await lesson.save();
    }

    let progress = await this.progressModel.findOne({
      userId: new Types.ObjectId(userId),
      lessonId: lesson._id,
    });
    if (!progress) {
      progress = await this.progressModel.create({
        userId: new Types.ObjectId(userId),
        lessonId: lesson._id,
        learningPathId: lesson.learningPathId,
        status: 'in_progress',
      });
    }

    return { lesson, progress };
  }

  private buildLessonFallback(subject: string, title: string, difficulty: string, lang: string) {
    const isCode = /program|web|frontend|backend|react|javascript|python|ai|software|game/i.test(subject);
    return {
      objectives: [
        `Understand the core concepts of ${title}`,
        `Apply ${title} in practical ${subject} scenarios (${difficulty} level)`,
        `Avoid common mistakes when working with ${title}`,
      ],
      theoreticalExplanation:
        lang === 'uz'
          ? `"${title}" mavzusi ${subject} yo'nalishining muhim qismidir. ${difficulty} darajadagi o'quvchilar uchun asosiy tamoyil — nazariyani darhol amaliy misollar bilan bog'lashdir. Ushbu darsda siz asosiy tushunchalarni, ularning real loyihalarda qo'llanishini va eng ko'p uchraydigan xatolarni qanday tuzatishni o'rganasiz.`
          : lang === 'ru'
            ? `Тема «${title}» является ключевой частью направления ${subject}. На уровне ${difficulty} важно сразу связывать теорию с практикой. В этом уроке вы изучите основные принципы, их применение в реальных задачах и разбор типичных ошибок.`
            : `"${title}" is a foundational topic in ${subject}. At the ${difficulty} level, the key is connecting core concepts directly to real-world examples. In this lesson, you will learn how ${title} works, why it matters, and how to apply it cleanly.`,
      practicalExamples: [
        `Real-world scenario 1: Applying ${title} to structure a clean ${subject} workflow.`,
        `Real-world scenario 2: Troubleshooting a typical issue in ${title}.`,
      ],
      codeExamples: isCode
        ? [
            {
              language: 'typescript',
              code: `// Example for ${title}\nfunction practiceLesson(topic: string): string {\n  return \`Mastering \${topic} step by step!\`;\n}\nconsole.log(practiceLesson('${title}'));`,
              explanation: `Demonstrates a clean, typed helper related to ${title}.`,
            },
          ]
        : [],
      interactiveExercises: [
        {
          prompt: `Explain in your own words how ${title} solves a real problem in ${subject}.`,
          hint: 'Focus on inputs, process, and expected result.',
          expectedOutcome: 'A clear 2-3 sentence explanation with one concrete example.',
        },
        {
          prompt: `Create a mini-example demonstrating ${title} at ${difficulty} level.`,
          hint: 'Start simple and verify each step.',
          expectedOutcome: 'Working mini-solution or structured outline.',
        },
      ],
      qaItems: [
        {
          question: `Why is ${title} important in ${subject}?`,
          answer: `It builds the mental model and practical foundation needed for more advanced ${subject} topics.`,
        },
        {
          question: `What is the most common beginner mistake in ${title}?`,
          answer: 'Skipping fundamentals and not testing assumptions with small examples.',
        },
      ],
      summary: `You explored the core principles, practical examples, and exercises for ${title} in ${subject}.`,
      additionalResources: [
        { title: `${subject} Official Guide`, url: 'https://developer.mozilla.org' },
      ],
    };
  }

  async askQuestion(
    userId: string,
    lessonId: string,
    question: string,
    mode: 'ask' | 'explain_differently' | 'explain_mistake' = 'ask',
    language = 'uz',
  ) {
    const lesson = await this.lessonModel.findOne({
      _id: new Types.ObjectId(lessonId),
      userId: new Types.ObjectId(userId),
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    await this.ensureSubjectLevelSelected(userId, lesson.subject);

    const modePrompt =
      mode === 'explain_differently'
        ? 'Re-explain the difficult concept using a fresh analogy and simpler language.'
        : mode === 'explain_mistake'
          ? 'Identify why the student might be confused or making a mistake, and show the correction clearly.'
          : 'Answer the student question clearly using the current lesson context.';

    const systemPrompt = `You are the ZORVIX AI Teacher teaching "${lesson.title}" (${lesson.subject}, level: ${lesson.difficulty}).
Lesson context: ${lesson.theoreticalExplanation.slice(0, 1200)}
${modePrompt}`;

    const result = await this.aiService.chatText(
      systemPrompt,
      [{ role: 'user', content: question }],
      language,
    );
    return result;
  }

  async markCompleted(userId: string, lessonId: string, timeSpentMinutes = 15) {
    const uid = new Types.ObjectId(userId);
    const lesson = await this.lessonModel.findOne({ _id: new Types.ObjectId(lessonId), userId: uid });
    if (!lesson) throw new NotFoundException('Lesson not found');
    await this.ensureSubjectLevelSelected(userId, lesson.subject);

    const progress = await this.progressModel.findOneAndUpdate(
      { userId: uid, lessonId: lesson._id },
      {
        $set: {
          learningPathId: lesson.learningPathId,
          status: 'completed',
          completedAt: new Date(),
        },
        $inc: { timeSpentMinutes },
      },
      { new: true, upsert: true },
    );

    if (/\benglish\b|\bmath/i.test(lesson.subject) && lesson.learningPathId) {
      const nextLesson = await this.lessonModel.findOne({
        learningPathId: lesson.learningPathId,
        userId: uid,
        order: lesson.order + 1,
      });
      if (nextLesson) {
        nextLesson.isUnlocked = true;
        await nextLesson.save();
        if (nextLesson.moduleId) {
          await this.moduleModel.findByIdAndUpdate(nextLesson.moduleId, {
            $set: { isUnlocked: true },
          });
        }
      }
    }

    await this.studentsService.addXp(userId, 50);
    const skillCategory = /\benglish\b/i.test(lesson.subject)
      ? 'Communication'
      : /\bmath/i.test(lesson.subject)
        ? 'Mathematics'
        : 'Programming';
    await this.studentsService.recordSkillProgress(userId, skillCategory, 5, 20);

    if (lesson.learningPathId) {
      const [total, completed] = await Promise.all([
        this.lessonModel.countDocuments({ learningPathId: lesson.learningPathId }),
        this.progressModel.countDocuments({
          learningPathId: lesson.learningPathId,
          userId: uid,
          status: 'completed',
        }),
      ]);
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
      await this.pathModel.findByIdAndUpdate(lesson.learningPathId, {
        $set: { progressPercent: percent },
      });
    }

    return progress;
  }
}
