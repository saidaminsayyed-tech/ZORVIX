import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LearningPath } from './schemas/learning-path.schema';
import { LearningModule as LearningModuleSchemaClass } from './schemas/learning-module.schema';
import { Lesson } from '../lessons/schemas/lesson.schema';
import { LessonProgress } from '../lessons/schemas/lesson-progress.schema';
import { AssessmentAttempt } from '../assessments/schemas/assessment-attempt.schema';
import { AssessmentsService } from '../assessments/assessments.service';
import { AIService } from '../ai/ai.service';
import { KnowledgeLevel } from '../common/enums/skillmap.enums';
import {
  LEARNING_SUBJECTS,
  LearningSubject,
  PlacementQuestion,
  SubjectLearningProgress,
} from './schemas/subject-learning-progress.schema';

const LEVELS = Object.values(KnowledgeLevel);
const PLACEMENT_QUESTION_COUNT = 8;

const PLACEMENT_QUESTION_BANK: Record<LearningSubject, PlacementQuestion[]> = {
  English: [
    { id: 'en-b-1', difficulty: KnowledgeLevel.BEGINNER, topic: 'Grammar', prompt: 'Choose the correct word: I ___ a student.', options: ['am', 'is', 'are', 'be'], correctAnswer: 'am', explanation: 'Use “am” with “I”.' },
    { id: 'en-b-2', difficulty: KnowledgeLevel.BEGINNER, topic: 'Vocabulary', prompt: 'What is the opposite of “hot”?', options: ['warm', 'cold', 'boiling', 'bright'], correctAnswer: 'cold', explanation: '“Cold” is the opposite of “hot”.' },
    { id: 'en-b-3', difficulty: KnowledgeLevel.BEGINNER, topic: 'Grammar', prompt: 'Choose the correct plural: one book, two ___.', options: ['book', 'books', 'bookes', 'bookies'], correctAnswer: 'books', explanation: 'Most English nouns form the plural by adding “-s”.' },
    { id: 'en-e-1', difficulty: KnowledgeLevel.ELEMENTARY, topic: 'Grammar', prompt: 'Yesterday, we ___ to the park.', options: ['go', 'goes', 'went', 'going'], correctAnswer: 'went', explanation: '“Yesterday” signals the past simple; the past form of “go” is “went”.' },
    { id: 'en-e-2', difficulty: KnowledgeLevel.ELEMENTARY, topic: 'Vocabulary', prompt: 'In “I look after my little brother,” what does “look after” mean?', options: ['search for', 'take care of', 'look at', 'wait for'], correctAnswer: 'take care of', explanation: '“Look after” means to take care of someone.' },
    { id: 'en-e-3', difficulty: KnowledgeLevel.ELEMENTARY, topic: 'Reading', prompt: 'Read: “Mina takes the bus at 8 and arrives at school at 8:30.” How does Mina travel to school?', options: ['By bus', 'On foot', 'By train', 'By bicycle'], correctAnswer: 'By bus', explanation: 'The passage says Mina takes the bus.' },
    { id: 'en-i-1', difficulty: KnowledgeLevel.INTERMEDIATE, topic: 'Grammar', prompt: 'She ___ English for three years.', options: ['studies', 'has studied', 'is study', 'study'], correctAnswer: 'has studied', explanation: 'The present perfect connects an action that began in the past with the present.' },
    { id: 'en-i-2', difficulty: KnowledgeLevel.INTERMEDIATE, topic: 'Grammar', prompt: 'If I had more free time, I ___ a new language.', options: ['learn', 'will learn', 'would learn', 'learned'], correctAnswer: 'would learn', explanation: 'The second conditional uses “would” in the result clause.' },
    { id: 'en-i-3', difficulty: KnowledgeLevel.INTERMEDIATE, topic: 'Reading', prompt: 'Read: “The road was flooded, so the match was postponed.” Why was the match postponed?', options: ['The road was flooded', 'The team arrived early', 'The match was too short', 'The weather was sunny'], correctAnswer: 'The road was flooded', explanation: 'The sentence gives the flooded road as the reason.' },
    { id: 'en-a-1', difficulty: KnowledgeLevel.ADVANCED, topic: 'Grammar', prompt: 'Had I known about the delay, I ___ earlier.', options: ['would leave', 'would have left', 'will have left', 'left'], correctAnswer: 'would have left', explanation: 'This inverted third conditional describes an unreal past result.' },
    { id: 'en-a-2', difficulty: KnowledgeLevel.ADVANCED, topic: 'Grammar', prompt: 'Choose the correct inversion: “No sooner ___ than the train left.”', options: ['we arrived', 'had we arrived', 'we had arrive', 'did we arrived'], correctAnswer: 'had we arrived', explanation: '“No sooner” at the beginning requires subject-auxiliary inversion.' },
    { id: 'en-a-3', difficulty: KnowledgeLevel.ADVANCED, topic: 'Writing', prompt: 'Which sentence uses a formal register?', options: ['Hey, send me that thing.', 'Please find the requested report attached.', 'Gimme the report.', 'That report is kinda cool.'], correctAnswer: 'Please find the requested report attached.', explanation: 'The wording is precise and appropriate for formal communication.' },
  ],
  Mathematics: [
    { id: 'ma-b-1', difficulty: KnowledgeLevel.BEGINNER, topic: 'Arithmetic', prompt: 'What is 8 × 7?', options: ['54', '56', '64', '48'], correctAnswer: '56', explanation: 'Eight groups of seven equal 56.' },
    { id: 'ma-b-2', difficulty: KnowledgeLevel.BEGINNER, topic: 'Arithmetic', prompt: 'What is 35 − 17?', options: ['18', '22', '28', '12'], correctAnswer: '18', explanation: '35 − 17 = 18.' },
    { id: 'ma-b-3', difficulty: KnowledgeLevel.BEGINNER, topic: 'Fractions', prompt: 'Which fraction is equivalent to 1/2?', options: ['2/3', '2/4', '3/5', '1/3'], correctAnswer: '2/4', explanation: 'Multiplying the numerator and denominator of 1/2 by 2 gives 2/4.' },
    { id: 'ma-e-1', difficulty: KnowledgeLevel.ELEMENTARY, topic: 'Fractions', prompt: 'What is 3/4 + 1/8?', options: ['4/12', '5/8', '7/8', '1'], correctAnswer: '7/8', explanation: '3/4 is 6/8, and 6/8 + 1/8 = 7/8.' },
    { id: 'ma-e-2', difficulty: KnowledgeLevel.ELEMENTARY, topic: 'Percentages', prompt: 'What is 15% of 200?', options: ['15', '20', '30', '45'], correctAnswer: '30', explanation: '0.15 × 200 = 30.' },
    { id: 'ma-e-3', difficulty: KnowledgeLevel.ELEMENTARY, topic: 'Equations', prompt: 'Solve: 4x = 28.', options: ['6', '7', '8', '24'], correctAnswer: '7', explanation: 'Divide both sides by 4: x = 7.' },
    { id: 'ma-i-1', difficulty: KnowledgeLevel.INTERMEDIATE, topic: 'Algebra', prompt: 'Solve: 3(x − 2) = 18.', options: ['4', '6', '8', '10'], correctAnswer: '8', explanation: 'Divide by 3 to get x − 2 = 6, then x = 8.' },
    { id: 'ma-i-2', difficulty: KnowledgeLevel.INTERMEDIATE, topic: 'Geometry', prompt: 'Two angles of a triangle are 35° and 65°. What is the third angle?', options: ['70°', '80°', '90°', '100°'], correctAnswer: '80°', explanation: 'Triangle angles total 180°; 180 − 35 − 65 = 80.' },
    { id: 'ma-i-3', difficulty: KnowledgeLevel.INTERMEDIATE, topic: 'Equations', prompt: 'Solve: 2x + 3 = 17.', options: ['5', '7', '10', '14'], correctAnswer: '7', explanation: 'Subtract 3 and divide by 2: x = 7.' },
    { id: 'ma-a-1', difficulty: KnowledgeLevel.ADVANCED, topic: 'Geometry', prompt: 'A right triangle has legs 6 and 8. What is its hypotenuse?', options: ['9', '10', '12', '14'], correctAnswer: '10', explanation: 'By the Pythagorean theorem, √(6² + 8²) = √100 = 10.' },
    { id: 'ma-a-2', difficulty: KnowledgeLevel.ADVANCED, topic: 'Algebra', prompt: 'If x + y = 10 and x − y = 2, what is x?', options: ['4', '5', '6', '8'], correctAnswer: '6', explanation: 'Adding the equations gives 2x = 12, so x = 6.' },
    { id: 'ma-a-3', difficulty: KnowledgeLevel.ADVANCED, topic: 'Equations', prompt: 'Solve: x² − 9 = 0.', options: ['x = 3 only', 'x = −3 only', 'x = −3 or x = 3', 'x = 9'], correctAnswer: 'x = −3 or x = 3', explanation: 'x² = 9 has two solutions: −3 and 3.' },
  ],
};

const SUBJECT_TOPICS: Record<LearningSubject, { category: string; topics: string[] }[]> = {
  English: [
    { category: 'Grammar', topics: ['Present simple and daily routines', 'Past simple and time expressions', 'Present perfect in real contexts', 'Conditionals for everyday decisions'] },
    { category: 'Vocabulary', topics: ['Word families and context clues', 'Common collocations', 'Phrasal verbs in conversation'] },
    { category: 'Reading', topics: ['Finding the main idea', 'Skimming and scanning', 'Making inferences from context'] },
    { category: 'Writing', topics: ['Building a clear paragraph', 'Writing a polite email', 'Supporting an opinion with reasons'] },
    { category: 'Listening', topics: ['Listening for key details', 'Recognizing connected speech', 'Taking useful listening notes'] },
    { category: 'Speaking', topics: ['Introducing yourself naturally', 'Explaining an opinion', 'Asking follow-up questions'] },
  ],
  Mathematics: [
    { category: 'Arithmetic', topics: ['Order of operations', 'Working with negative numbers', 'Ratios and unit rates'] },
    { category: 'Algebra', topics: ['Simplifying expressions', 'Using variables in word problems', 'Expanding and factoring expressions'] },
    { category: 'Geometry', topics: ['Angles and parallel lines', 'Area and perimeter', 'Properties of triangles'] },
    { category: 'Fractions', topics: ['Equivalent fractions', 'Adding fractions with unlike denominators', 'Fractions of quantities'] },
    { category: 'Percentages', topics: ['Finding a percentage of a quantity', 'Percentage increase and decrease', 'Discounts and tax'] },
    { category: 'Equations', topics: ['One-step equations', 'Multi-step linear equations', 'Equations with brackets'] },
    { category: 'Problem Solving', topics: ['Turning a word problem into an equation', 'Choosing a useful strategy', 'Checking whether an answer is reasonable'] },
  ],
};

const normalizeAnswer = (value: string) => value.trim().toLocaleLowerCase().replace(/\s+/g, ' ');

@Injectable()
export class LearningService {
  private readonly logger = new Logger(LearningService.name);

  constructor(
    @InjectModel(LearningPath.name) private readonly pathModel: Model<LearningPath>,
    @InjectModel(LearningModuleSchemaClass.name)
    private readonly moduleModel: Model<LearningModuleSchemaClass>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<Lesson>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgress>,
    @InjectModel(SubjectLearningProgress.name)
    private readonly subjectProgressModel: Model<SubjectLearningProgress>,
    @InjectModel(AssessmentAttempt.name)
    private readonly attemptModel: Model<AssessmentAttempt>,
    private readonly aiService: AIService,
    private readonly assessmentsService: AssessmentsService,
  ) {}

  async getSubjectStatuses(userId: string) {
    const uid = new Types.ObjectId(userId);
    const statuses = await Promise.all(
      LEARNING_SUBJECTS.map(async (subject) => {
        const progress = await this.subjectProgressModel.findOne({ userId: uid, subject });
        const lessons = await this.lessonModel
          .find({ userId: uid, subject })
          .sort({ createdAt: -1 });
        const lessonIds = lessons.map((lesson) => lesson._id);
        const [lessonProgress, attempts] = await Promise.all([
          this.progressModel.find({ userId: uid, lessonId: { $in: lessonIds } }),
          this.attemptModel
            .find({ userId: uid, lessonId: { $in: lessonIds } })
            .sort({ createdAt: -1 })
            .limit(20),
        ]);
        const completedIds = new Set(
          lessonProgress.filter((item) => item.status === 'completed').map((item) => item.lessonId.toString()),
        );
        const progressMap = new Map(lessonProgress.map((item) => [item.lessonId.toString(), item]));
        const averageExamScore = attempts.length
          ? Math.round(attempts.reduce((sum, attempt) => sum + attempt.scorePercent, 0) / attempts.length)
          : null;
        const observedWeakTopics = Array.from(
          new Set([
            ...(progress?.weakTopics || []),
            ...attempts.flatMap((attempt) => attempt.weakTopics),
          ]),
        ).slice(0, 8);

        return {
          subject,
          level: progress?.level || KnowledgeLevel.BEGINNER,
          placementStatus: progress?.placementStatus || 'not_started',
          placementIndex: progress?.placementIndex || 0,
          strengths: progress?.strengths || [],
          weakTopics: observedWeakTopics,
          assessmentSummary: progress?.assessmentSummary || '',
          completedLessons: lessons.filter((lesson) => completedIds.has(lesson._id.toString())).length,
          averageExamScore,
          examCount: attempts.length,
          lessons: lessons.slice(0, 30).map((lesson) => ({
            _id: lesson._id,
            title: lesson.title,
            subject: lesson.subject,
            difficulty: lesson.difficulty,
            createdAt: lesson.createdAt,
            isUnlocked: lesson.isUnlocked,
            progress: progressMap.get(lesson._id.toString()) || {
              status: 'not_started',
              timeSpentMinutes: 0,
            },
          })),
        };
      }),
    );
    return statuses;
  }

  async startPlacement(userId: string, subject: LearningSubject, language = 'uz') {
    const uid = new Types.ObjectId(userId);
    let progress = await this.subjectProgressModel.findOne({ userId: uid, subject });
    if (!progress) {
      progress = await this.subjectProgressModel.create({ userId: uid, subject });
    }

    if (progress.placementStatus === 'completed') {
      return this.placementResult(progress);
    }

    if (progress.placementStatus === 'not_started') {
      const uzbekMathPrompts: Record<string, string> = {
        'ma-b-1': '8 × 7 nechaga teng?',
        'ma-b-2': '35 − 17 nechaga teng?',
        'ma-b-3': 'Qaysi kasr 1/2 ga teng?',
        'ma-e-1': '3/4 + 1/8 nechaga teng?',
        'ma-e-2': '200 ning 15 foizi nechaga teng?',
        'ma-e-3': 'Tenglamani yeching: 4x = 28.',
        'ma-i-1': 'Tenglamani yeching: 3(x − 2) = 18.',
        'ma-i-2': 'Uchburchakning ikki burchagi 35° va 65°. Uchinchi burchak nechaga teng?',
        'ma-i-3': 'Tenglamani yeching: 2x + 3 = 17.',
        'ma-a-1': 'To‘g‘ri burchakli uchburchakning katetlari 6 va 8. Gipotenuza nechaga teng?',
        'ma-a-2': 'Agar x + y = 10 va x − y = 2 bo‘lsa, x nechaga teng?',
        'ma-a-3': 'Tenglamani yeching: x² − 9 = 0.',
      };
      const questions = PLACEMENT_QUESTION_BANK[subject].map((question) => ({
        ...question,
        prompt:
          subject === 'Mathematics' && language === 'uz'
            ? uzbekMathPrompts[question.id] || question.prompt
            : question.prompt,
      }));
      progress.placementQuestions = questions;
      progress.placementAnswers = [];
      progress.placementIndex = 0;
      progress.adaptiveDifficulty = 0;
      progress.currentQuestionId = this.choosePlacementQuestion(questions, 0, []).id;
      progress.placementStatus = 'in_progress';
      await progress.save();
    }

    return this.placementQuestionResponse(progress);
  }

  async selectEnglishLevel(
    userId: string,
    level: KnowledgeLevel,
    language = 'uz',
  ) {
    const uid = new Types.ObjectId(userId);
    let progress = await this.subjectProgressModel.findOne({
      userId: uid,
      subject: 'English',
    });
    if (!progress) {
      progress = await this.subjectProgressModel.create({
        userId: uid,
        subject: 'English',
      });
    }

    progress.level = level;
    progress.placementStatus = 'completed';
    progress.placementIndex = 0;
    progress.adaptiveDifficulty = LEVELS.indexOf(level);
    progress.currentQuestionId = '';
    progress.placementQuestions = [];
    progress.placementAnswers = [];
    progress.strengths = [];
    progress.weakTopics = [];
    progress.assessmentSummary =
      language === 'ru'
        ? `Вы выбрали уровень английского языка: ${level}.`
        : language === 'en'
          ? `You selected ${level} as your English level.`
          : `Siz ingliz tili darajasini ${level} deb tanladingiz.`;
    progress.placementCompletedAt = new Date();
    await progress.save();
    return this.placementResult(progress);
  }

  async answerPlacement(
    userId: string,
    subject: LearningSubject,
    questionId: string,
    answer: string,
    language = 'uz',
  ) {
    if (!answer.trim()) throw new BadRequestException('An answer is required');
    const progress = await this.subjectProgressModel.findOne({
      userId: new Types.ObjectId(userId),
      subject,
    });
    if (!progress || progress.placementStatus !== 'in_progress') {
      throw new BadRequestException('Start the placement assessment before answering');
    }
    if (progress.currentQuestionId !== questionId) {
      throw new BadRequestException('This is not the current placement question');
    }

    const question = progress.placementQuestions.find((item) => item.id === questionId);
    if (!question) throw new NotFoundException('Placement question not found');
    const isCorrect = normalizeAnswer(answer) === normalizeAnswer(question.correctAnswer);
    progress.placementAnswers.push({
      questionId,
      answer: answer.trim(),
      isCorrect,
      difficulty: question.difficulty,
      topic: question.topic,
    });
    progress.placementIndex += 1;

    const nextDifficulty = Math.max(
      0,
      Math.min(LEVELS.length - 1, progress.adaptiveDifficulty + (isCorrect ? 1 : -1)),
    );
    const askedIds = progress.placementAnswers.map((item) => item.questionId);
    const hasQuestionAtNextLevel = progress.placementQuestions.some(
      (item) =>
        LEVELS.indexOf(item.difficulty) === nextDifficulty && !askedIds.includes(item.id),
    );
    if (progress.placementIndex >= PLACEMENT_QUESTION_COUNT || !hasQuestionAtNextLevel) {
      return this.completePlacement(progress, subject, language);
    }

    const nextQuestion = this.choosePlacementQuestion(
      progress.placementQuestions,
      nextDifficulty,
      askedIds,
    );
    progress.adaptiveDifficulty = LEVELS.indexOf(nextQuestion.difficulty);
    progress.currentQuestionId = nextQuestion.id;
    await progress.save();
    return this.placementQuestionResponse(progress);
  }

  private async completePlacement(
    progress: SubjectLearningProgress,
    subject: LearningSubject,
    language: string,
  ) {
    const fallbackResult = this.buildPlacementResult(progress, language);
    const { data } = await this.aiService.chatJson(
      'You are an adaptive language and mathematics placement assessor. Use only the recorded answers. Return an encouraging, evidence-based result, not a judgment of ability.',
      `Subject: ${subject}\nRecorded answers: ${JSON.stringify(progress.placementAnswers)}\nRule-based level estimate: ${fallbackResult.level}\nReturn JSON with level (one of Beginner, Elementary, Intermediate, Advanced), strengths (string[]), weakTopics (string[]), and summary (string).`,
      fallbackResult,
      language,
    );
    progress.level = LEVELS.includes(data.level as KnowledgeLevel)
      ? (data.level as KnowledgeLevel)
      : fallbackResult.level;
    progress.strengths = Array.isArray(data.strengths)
      ? data.strengths.slice(0, 5)
      : fallbackResult.strengths;
    progress.weakTopics = Array.isArray(data.weakTopics)
      ? data.weakTopics.slice(0, 5)
      : fallbackResult.weakTopics;
    progress.assessmentSummary =
      typeof data.summary === 'string' && data.summary.trim()
        ? data.summary
        : fallbackResult.summary;
    progress.placementStatus = 'completed';
    progress.currentQuestionId = '';
    progress.placementCompletedAt = new Date();
    await progress.save();
    return this.placementResult(progress);
  }

  async recommendSubject(userId: string, language = 'uz') {
    const statuses = await this.getSubjectStatuses(userId);
    const recommendation = [...statuses].sort((a, b) => {
      const scoreA = (a.averageExamScore ?? 50) - a.weakTopics.length * 5 - a.completedLessons;
      const scoreB = (b.averageExamScore ?? 50) - b.weakTopics.length * 5 - b.completedLessons;
      return scoreA - scoreB;
    })[0];
    const fallback = {
      subject: recommendation.subject,
      reason:
        recommendation.weakTopics.length > 0
          ? `This subject has topics to strengthen: ${recommendation.weakTopics.slice(0, 3).join(', ')}.`
          : `This subject has less completed learning history, so a focused lesson is a useful next step.`,
    };
    const { data } = await this.aiService.chatJson(
      'You are a supportive ZORVIX learning mentor. Recommend exactly one of English or Mathematics using only the supplied progress.',
      `Progress: ${JSON.stringify(statuses)}\nReturn JSON with subject ("English" or "Mathematics") and a short reason.`,
      fallback,
      language,
    );
    return {
      subject: LEARNING_SUBJECTS.includes(data.subject as LearningSubject)
        ? data.subject
        : fallback.subject,
      reason: typeof data.reason === 'string' ? data.reason : fallback.reason,
    };
  }

  async generateSubjectLesson(
    userId: string,
    subject: LearningSubject,
    learningRequest = '',
    language = 'uz',
  ) {
    const uid = new Types.ObjectId(userId);
    const subjectProgress = await this.subjectProgressModel.findOne({
      userId: uid,
      subject,
    });
    if (subjectProgress?.placementStatus !== 'completed') {
      throw new BadRequestException(`Complete the ${subject} level selection before the first lesson`);
    }

    const recentLessons = await this.lessonModel
      .find({
        userId: uid,
        subject,
      })
      .sort({ createdAt: -1 })
      .limit(20);
    const ids = recentLessons.map((lesson) => lesson._id);
    const attempts = ids.length
      ? await this.attemptModel.find({ userId: uid, lessonId: { $in: ids } }).sort({ createdAt: -1 }).limit(20)
      : [];
    const weakTopics = [
      ...subjectProgress.weakTopics,
      ...attempts.flatMap((attempt) => attempt.weakTopics),
    ];
    const topic = this.chooseLessonTopic(subject, weakTopics, recentLessons, learningRequest);
    const level = subjectProgress.level;

    let path = await this.pathModel.findOne({ userId: uid, subject, isActive: true });
    if (!path) {
      path = await this.pathModel.create({
        userId: uid,
        subject,
        learningGoal: `Build practical ${subject} skills`,
        initialLevel: level,
        currentLevel: level,
        language,
        aiEvaluationSummary: subjectProgress.assessmentSummary,
        progressPercent: 0,
      });
    } else {
      path.currentLevel = level;
      path.language = language;
      await path.save();
    }

    const order = (await this.lessonModel.countDocuments({ learningPathId: path._id })) + 1;
    const module = await this.moduleModel.create({
      learningPathId: path._id,
      userId: uid,
      title: topic.topic,
      description: `${topic.category} practice adapted to ${level}`,
      order,
      isUnlocked: true,
      isCompleted: false,
    });

    const fallback = this.buildSubjectLesson(subject, topic, level, language);
    const prompt = `Create a fresh, personalized ${subject} lesson.
Student level: ${level}
Focus category: ${topic.category}
Lesson topic: ${topic.topic}
Student request: ${learningRequest.trim().slice(0, 180) || 'Recommend a useful topic'}
Placement strengths: ${subjectProgress.strengths.join(', ') || 'Not recorded'}
Weak topics from placement and exams: ${weakTopics.slice(0, 8).join(', ') || 'None recorded'}
Recent lessons to avoid repeating: ${recentLessons.slice(0, 8).map((lesson) => lesson.title).join('; ') || 'None'}
The explanation and instructions must be in ${language === 'uz' ? 'Uzbek' : language === 'ru' ? 'Russian' : 'English'}.
For English lessons, teach practical English language skills. For Mathematics, teach correct mathematical reasoning.
Return JSON with objectives (string[]), theoreticalExplanation (clear explanation), practicalExamples (string[]), interactiveExercises ([{prompt,hint,expectedOutcome}]), qaItems ([{question,answer}]), summary (string), and additionalResources ([{title,url}]).
Include a worked example, at least two exercises, and a concise summary. Do not repeat recent lesson topics.`;
    const { data, isMock } = await this.aiService.chatJson(
      'You are an expert English and Mathematics tutor. Generate accurate, level-appropriate lessons with clear explanations and worked examples.',
      prompt,
      fallback,
      language,
    );
    const objectives = Array.isArray(data.objectives)
      ? data.objectives.filter((item) => typeof item === 'string' && item.trim())
      : [];
    const practicalExamples = Array.isArray(data.practicalExamples)
      ? data.practicalExamples.filter((item) => typeof item === 'string' && item.trim())
      : [];
    const interactiveExercises = Array.isArray(data.interactiveExercises)
      ? data.interactiveExercises.filter(
          (item) =>
            item &&
            typeof item.prompt === 'string' &&
            typeof item.hint === 'string' &&
            typeof item.expectedOutcome === 'string',
        )
      : [];
    const qaItems = Array.isArray(data.qaItems)
      ? data.qaItems.filter(
          (item) =>
            item &&
            typeof item.question === 'string' &&
            typeof item.answer === 'string',
        )
      : [];
    const additionalResources = Array.isArray(data.additionalResources)
      ? data.additionalResources.filter(
          (item) =>
            item && typeof item.title === 'string' && typeof item.url === 'string',
        )
      : [];

    const lesson = await this.lessonModel.create({
      learningPathId: path._id,
      moduleId: module._id,
      userId: uid,
      subject,
      title: typeof data.title === 'string' && data.title.trim() ? data.title : topic.topic,
      order,
      difficulty: level,
      language,
      objectives: objectives.length ? objectives : fallback.objectives,
      theoreticalExplanation:
        typeof data.theoreticalExplanation === 'string' && data.theoreticalExplanation.trim()
          ? data.theoreticalExplanation
          : fallback.theoreticalExplanation,
      practicalExamples:
        practicalExamples.length >= 2 ? practicalExamples : fallback.practicalExamples,
      codeExamples: [],
      interactiveExercises: interactiveExercises.length >= 2
        ? interactiveExercises
        : fallback.interactiveExercises,
      qaItems: qaItems.length ? qaItems : fallback.qaItems,
      summary:
        typeof data.summary === 'string' && data.summary.trim()
          ? data.summary
          : fallback.summary,
      additionalResources,
      generationMode: isMock ? 'fallback' : 'ai',
      isUnlocked: true,
    });

    let exam: { assessment: any; questions: any[]; isMock: boolean } | null = null;
    let examError = false;
    try {
      exam = await this.assessmentsService.generateForLesson(userId, lesson._id.toString(), 6, language);
    } catch (error) {
      examError = true;
      this.logger.error(
        `Optional exam generation failed for lesson ${lesson._id.toString()}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return {
      lesson,
      level,
      topic,
      isMock,
      exam: exam ? { _id: exam.assessment._id, title: exam.assessment.title } : null,
      examError,
    };
  }

  private placementQuestionResponse(progress: SubjectLearningProgress) {
    const question = progress.placementQuestions.find(
      (item) => item.id === progress.currentQuestionId,
    );
    if (!question) throw new NotFoundException('Current placement question not found');
    return {
      subject: progress.subject,
      status: progress.placementStatus,
      answeredCount: progress.placementIndex,
      totalQuestions: PLACEMENT_QUESTION_COUNT,
      question: {
        id: question.id,
        difficulty: question.difficulty,
        topic: question.topic,
        prompt: question.prompt,
        options: question.options,
      },
    };
  }

  private placementResult(progress: SubjectLearningProgress) {
    return {
      subject: progress.subject,
      status: progress.placementStatus,
      answeredCount: progress.placementIndex,
      totalQuestions: progress.placementIndex,
      question: null,
      result: {
        level: progress.level,
        strengths: progress.strengths,
        weakTopics: progress.weakTopics,
        summary: progress.assessmentSummary,
      },
    };
  }

  private choosePlacementQuestion(
    questions: PlacementQuestion[],
    difficulty: number,
    askedIds: string[],
  ): PlacementQuestion {
    const available = questions.filter((question) => !askedIds.includes(question.id));
    const target = LEVELS[difficulty];
    const preferred = available.filter((question) => question.difficulty === target);
    const candidates =
      preferred.length > 0
        ? preferred
        : [...available].sort(
            (a, b) =>
              Math.abs(LEVELS.indexOf(a.difficulty) - difficulty) -
              Math.abs(LEVELS.indexOf(b.difficulty) - difficulty),
          );
    if (!candidates.length) throw new BadRequestException('No placement questions remain');
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private buildPlacementResult(progress: SubjectLearningProgress, language = 'uz') {
    const resultsByLevel = LEVELS.map((level) =>
      progress.placementAnswers.filter((answer) => answer.difficulty === level),
    );
    let level = KnowledgeLevel.BEGINNER;
    for (let index = 0; index < resultsByLevel.length; index += 1) {
      const answers = resultsByLevel[index];
      if (!answers.length || answers.filter((answer) => answer.isCorrect).length / answers.length < 0.6) {
        break;
      }
      level = LEVELS[index];
    }
    const strengths = Array.from(
      new Set(progress.placementAnswers.filter((answer) => answer.isCorrect).map((answer) => answer.topic)),
    );
    const weakTopics = Array.from(
      new Set(progress.placementAnswers.filter((answer) => !answer.isCorrect).map((answer) => answer.topic)),
    );
    const strengthList = strengths.length
      ? strengths.join(', ')
      : language === 'uz'
        ? 'asosiy tushunchalar'
        : language === 'ru'
          ? 'базовые понятия'
          : 'foundational concepts';
    const weakList = weakTopics.length
      ? weakTopics.join(', ')
      : language === 'uz'
        ? 'muntazam mashq qilish'
        : language === 'ru'
          ? 'регулярная практика'
          : 'consistent practice';
    return {
      level,
      strengths: strengths.length ? strengths : [strengthList],
      weakTopics: weakTopics.length ? weakTopics : [weakList],
      summary:
        language === 'uz'
          ? `Natija: ${level}. Kuchli tomonlar: ${strengthList}. Keyingi darslarda mustahkamlang: ${weakList}.`
          : language === 'ru'
            ? `Результат: ${level}. Сильные стороны: ${strengthList}. В следующих уроках закрепите: ${weakList}.`
            : `Result: ${level}. Strengths: ${strengthList}. Focus next on: ${weakList}.`,
    };
  }

  private chooseLessonTopic(
    subject: LearningSubject,
    weakTopics: string[],
    recentLessons: Lesson[],
    learningRequest: string,
  ) {
    const options = SUBJECT_TOPICS[subject].flatMap((category) =>
      category.topics.map((topic) => ({ category: category.category, topic })),
    );
    const requested = learningRequest.trim().toLocaleLowerCase();
    const repeatedTopics = recentLessons.map((lesson) => lesson.title.toLocaleLowerCase());
    const ranked = options
      .map((option, index) => {
        const lowerTopic = option.topic.toLocaleLowerCase();
        const weakMatch = weakTopics.some(
          (weak) =>
            lowerTopic.includes(weak.toLocaleLowerCase()) ||
            weak.toLocaleLowerCase().includes(option.category.toLocaleLowerCase()),
        );
        const requestedMatch =
          requested.length > 0 &&
          (lowerTopic.includes(requested) || requested.includes(option.category.toLocaleLowerCase()));
        const wasRecent = repeatedTopics.some(
          (title) => title.includes(lowerTopic) || lowerTopic.includes(title),
        );
        return {
          ...option,
          index,
          score: (weakMatch ? 100 : 0) + (requestedMatch ? 80 : 0) - (wasRecent ? 200 : 0),
        };
      })
      .sort((a, b) => b.score - a.score || a.index - b.index);
    const bestScore = ranked[0]?.score ?? 0;
    const bestCandidates = ranked.filter((item) => item.score === bestScore);
    const selected = bestCandidates[Math.floor(Math.random() * bestCandidates.length)] || options[0];
    return { category: selected.category, topic: selected.topic };
  }

  private buildSubjectLesson(
    subject: LearningSubject,
    topic: { category: string; topic: string },
    level: KnowledgeLevel,
    language: string,
  ) {
    const isUzbek = language === 'uz';
    const isEnglishLesson = subject === 'English';
    const englishContent: Record<string, { explanation: string; examples: string[]; exercise: string; hint: string }> = {
      Grammar: {
        explanation: isUzbek
          ? `${topic.topic}: gapdagi vaqt belgisi va ma’noni aniqlab, shunga mos grammatik shaklni tanlang. Masalan, “I study every day” odatni, “I studied yesterday” tugagan o‘tgan ishni bildiradi. Qoidani savol va inkor shakllarida ham tekshiring.`
          : `${topic.topic}: identify the time clue and meaning, then choose the matching grammatical form. “I study every day” describes a habit; “I studied yesterday” describes a finished past action. Check the rule in questions and negatives too.`,
        examples: ['I study every day. / She studies every day.', 'We visited the museum yesterday.'],
        exercise: 'Write two original sentences that use the grammar pattern from this lesson.',
        hint: 'Underline the time clue and check whether the subject changes the verb form.',
      },
      Vocabulary: {
        explanation: isUzbek
          ? `${topic.topic}: yangi so‘zni gap ichida o‘rganing. Atrofidagi so‘zlar ma’noni topishga yordam beradi; so‘ng so‘zni odatiy birikma bilan ishlatib ko‘ring. Masalan, “make a decision” deyiladi, “do a decision” emas.`
          : `${topic.topic}: learn a new word in context. Nearby words help you infer its meaning; then practice it in a natural collocation. For example, English says “make a decision,” not “do a decision.”`,
        examples: ['make a decision', 'The word “bright” can describe strong light or a clever person.'],
        exercise: 'Choose one new word, infer its meaning from a sentence, and use it in a natural phrase.',
        hint: 'Look at nearby words and check whether the word is a noun, verb, or adjective.',
      },
      Reading: {
        explanation: isUzbek
          ? `${topic.topic}: matnni o‘qishdan oldin sarlavhaga qarang. Birinchi o‘qishda asosiy fikrni toping, keyin kerakli sana, sabab yoki dalilni qidiring. Notanish so‘zning ma’nosini gap kontekstidan taxmin qiling.`
          : `${topic.topic}: preview the title before reading. On the first pass, find the main idea; then scan for a date, reason, or supporting detail. Infer unfamiliar words from their sentence context.`,
        examples: ['Read a title and predict the topic before reading the paragraph.', 'In “The match was delayed because it rained,” the rain is the reason.'],
        exercise: 'Read a short paragraph and write its main idea plus one supporting detail.',
        hint: 'Do not translate every word; look for repeated key words and connecting phrases.',
      },
      Writing: {
        explanation: isUzbek
          ? `${topic.topic}: avval bitta aniq asosiy fikr yozing. Keyingi gapda sabab yoki dalil keltiring, so‘ng fikrni yakunlang. Bog‘lovchilar gaplar orasidagi mantiqiy aloqani ko‘rsatadi.`
          : `${topic.topic}: begin with one clear main idea. Support it with a reason or detail, then close the paragraph. Linking words make the relationship between sentences clear.`,
        examples: ['I enjoy cycling because it keeps me active. I also discover new places.', 'First, plan the main point; then add evidence and a closing sentence.'],
        exercise: 'Write a short paragraph with a main point, two supporting details, and a closing sentence.',
        hint: 'Keep each sentence connected to the same main idea.',
      },
      Listening: {
        explanation: isUzbek
          ? `${topic.topic}: tinglashdan oldin mavzuni taxmin qiling. Birinchi tinglashda umumiy mazmunni, ikkinchisida esa ism, vaqt va sabab kabi kalit ma’lumotlarni yozib oling. Har bir so‘zni ushlashga urinmang.`
          : `${topic.topic}: predict the topic before listening. On the first listen, focus on the gist; on the second, note key details such as names, times, and reasons. You do not need to catch every word.`,
        examples: ['Listen for “because” to identify a reason.', 'A time such as “at half past eight” is a detail worth noting.'],
        exercise: 'Listen to a short English clip twice and write its main idea and three details.',
        hint: 'Use the second listen to check only the details you missed.',
      },
      Speaking: {
        explanation: isUzbek
          ? `${topic.topic}: javobni qisqa reja bilan tuzing: fikr, sabab va misol. Tabiiy pauza qiling, aniq iboralarni tanlang va suhbatdoshga bitta qo‘shimcha savol bering.`
          : `${topic.topic}: plan a response with a simple structure: opinion, reason, and example. Pause naturally, choose precise phrases, and ask one follow-up question to keep the conversation going.`,
        examples: ['“I prefer reading because it helps me relax. For example, I read before bed.”', '“What do you think about it?” invites the other speaker to continue.'],
        exercise: 'Give a 30-second spoken answer to a question using one reason and one example.',
        hint: 'Write three keywords first, then speak without reading a full script.',
      },
    };
    const mathematicsContent: Record<string, { explanation: string; examples: string[]; exercise: string; hint: string }> = {
      Arithmetic: {
        explanation: isUzbek
          ? `${topic.topic}: amallar tartibiga rioya qiling — avval qavs, keyin daraja, ko‘paytirish/bo‘lish, so‘ng qo‘shish/ayirish. Masalan, 3 + 4 × 2 = 11, chunki ko‘paytirish oldin bajariladi.`
          : `${topic.topic}: follow the order of operations—parentheses, powers, multiplication/division, then addition/subtraction. For example, 3 + 4 × 2 = 11 because multiplication comes first.`,
        examples: ['3 + 4 × 2 = 3 + 8 = 11.', 'For a negative number, −3 + 8 = 5.'],
        exercise: 'Solve a two-step arithmetic expression and explain the order you used.',
        hint: 'Mark the operation with the highest priority before calculating.',
      },
      Algebra: {
        explanation: isUzbek
          ? `${topic.topic}: noma’lum sonni harf bilan belgilang va o‘xshash hadlarni birlashtiring. Masalan, 2x + 3x − 4 = 5x − 4. Ifodani soddalashtirganda tenglik yaratmang; tenglama bo‘lsa, ikkala tomonda bir xil amalni bajaring.`
          : `${topic.topic}: represent an unknown with a variable and combine like terms. For example, 2x + 3x − 4 = 5x − 4. Simplifying an expression does not create an equation; when solving an equation, do the same operation on both sides.`,
        examples: ['2x + 3x − 4 = 5x − 4.', 'If x = 3, then 2x + 1 = 7.'],
        exercise: 'Simplify an expression with a variable and verify it using a value for the variable.',
        hint: 'Combine only terms with the same variable part.',
      },
      Geometry: {
        explanation: isUzbek
          ? `${topic.topic}: shaklni chizing va ma’lum o‘lchamlarni belgilang. Uchburchak ichki burchaklari yig‘indisi 180°; to‘g‘ri burchakli uchburchakda a² + b² = c². Masalan, katetlar 3 va 4 bo‘lsa, gipotenuza 5.`
          : `${topic.topic}: sketch the shape and label known measurements. A triangle's interior angles total 180°; for a right triangle, a² + b² = c². For example, legs 3 and 4 give a hypotenuse of 5.`,
        examples: ['A triangle with angles 35° and 65° has a third angle of 80°.', 'A rectangle 5 units by 3 units has area 15 square units.'],
        exercise: 'Draw a shape, label its known measurements, and calculate the requested angle or length.',
        hint: 'Write the relevant geometry rule next to your diagram.',
      },
      Fractions: {
        explanation: isUzbek
          ? `${topic.topic}: maxrajlar teng bo‘lmasa, umumiy maxraj toping; so‘ng suratlarni qo‘shing yoki ayiring. Misol: 1/2 + 1/4 = 2/4 + 1/4 = 3/4. Javobni imkon bo‘lsa qisqartiring.`
          : `${topic.topic}: if denominators differ, find a common denominator before adding or subtracting numerators. Example: 1/2 + 1/4 = 2/4 + 1/4 = 3/4. Simplify the result when possible.`,
        examples: ['1/2 + 1/4 = 3/4.', '3/4 of 20 is (3 × 20) ÷ 4 = 15.'],
        exercise: 'Solve a fraction problem and show how you chose a common denominator.',
        hint: 'Change the numerator and denominator by the same factor.',
      },
      Percentages: {
        explanation: isUzbek
          ? `${topic.topic}: p% = p/100. Foizni miqdorga ko‘paytiring. Misol: 15% of 200 = 0.15 × 200 = 30. Foizli o‘zgarishda hisobni boshlang‘ich qiymatga nisbatan bajaring.`
          : `${topic.topic}: p% = p/100. Multiply the decimal by the quantity. Example: 15% of 200 = 0.15 × 200 = 30. For percentage change, calculate relative to the original value.`,
        examples: ['20% of 50 = 0.20 × 50 = 10.', 'A 10% discount on 80 is 8, so the new price is 72.'],
        exercise: 'Calculate a percentage change and state which value is the original.',
        hint: 'Convert the percentage to a decimal before multiplying.',
      },
      Equations: {
        explanation: isUzbek
          ? `${topic.topic}: noma’lumni yolg‘iz qoldirish uchun tenglikning ikki tomonida bir xil amalni bajaring. Misol: 2x + 3 = 11 → 2x = 8 → x = 4. Natijani asl tenglamaga qo‘yib tekshiring.`
          : `${topic.topic}: isolate the unknown by performing the same operation on both sides. Example: 2x + 3 = 11 → 2x = 8 → x = 4. Substitute the result into the original equation to check it.`,
        examples: ['4x = 28 → x = 7.', '3(x − 2) = 18 → x − 2 = 6 → x = 8.'],
        exercise: 'Solve a multi-step equation and verify the result by substitution.',
        hint: 'Undo addition/subtraction before multiplication/division.',
      },
      'Problem Solving': {
        explanation: isUzbek
          ? `${topic.topic}: masalani o‘z so‘zingiz bilan qayta ayting, ma’lum va noma’lum qiymatlarni yozing, keyin ularni bog‘laydigan amal yoki tenglamani tanlang. Javobni taxminiy qiymat bilan tekshiring.`
          : `${topic.topic}: restate the problem, list the known and unknown values, then choose an operation or equation that connects them. Check whether the answer is reasonable by estimating first.`,
        examples: ['“Three more than twice a number is 11” becomes 2x + 3 = 11, so x = 4.', 'Estimate first: 19% of 200 should be close to 20% of 200.'],
        exercise: 'Turn a short word problem into an equation, solve it, and check the meaning of your answer.',
        hint: 'Define the unknown before choosing an operation.',
      },
    };
    const selectedContent = isEnglishLesson
      ? englishContent[topic.category] || englishContent.Grammar
      : mathematicsContent[topic.category] || mathematicsContent.Algebra;
    const explanation = selectedContent.explanation;
    const additionalResources: { title: string; url: string }[] = [];
    return {
      title: topic.topic,
      objectives: [
        isUzbek ? `${topic.topic} mavzusining asosiy g‘oyasini tushunish` : `Understand the core idea in ${topic.topic}`,
        isUzbek ? `${topic.topic} usulini ${level} darajasida qo‘llash` : `Apply ${topic.topic} at ${level} level`,
        isUzbek ? 'Misolni tushuntirish va keng tarqalgan xatoni tuzatish' : 'Explain one example and correct a common mistake',
      ],
      theoreticalExplanation: explanation,
      practicalExamples: selectedContent.examples,
      interactiveExercises: [
        {
          prompt: selectedContent.exercise,
          hint: selectedContent.hint,
          expectedOutcome: isUzbek
            ? 'Qadamlar ko‘rsatilgan to‘g‘ri yechim va qisqa izoh.'
            : 'A correct worked example with a short explanation.',
        },
        {
          prompt: isEnglishLesson
            ? isUzbek
              ? 'Amaliy misolni boshqa shaxs yoki vaziyat bilan qayta tuzing.'
              : 'Rewrite the practical example with a different subject or situation.'
            : 'Change one value in the example and solve the new problem.',
          hint: 'Keep the same method; change only one detail at a time.',
          expectedOutcome: isUzbek
            ? 'Shu tushunchani ko‘rsatadigan ikkinchi to‘g‘ri misol.'
            : 'A second correct example showing the same concept.',
        },
      ],
      qaItems: [
        {
          question: `What is the key idea in ${topic.topic}?`,
          answer: explanation,
        },
      ],
      summary: isUzbek
        ? `${topic.topic} darsida asosiy qoida, ishlangan misol va mustaqil mashqni ko‘rdingiz. Usulni mustahkamlash uchun mashqlarni yechib, javobingizni misol bilan tekshiring.`
        : `In this ${topic.topic} lesson, you studied the key rule, a worked example, and independent practice. Complete the exercises and verify your answer with an example.`,
      additionalResources,
    };
  }

  async createPersonalizedPath(
    userId: string,
    dto: {
      subject: string;
      learningGoal: string;
      knowledgeLevel: KnowledgeLevel;
      language?: string;
    },
  ) {
    if (!LEARNING_SUBJECTS.some((subject) => subject === dto.subject)) {
      throw new BadRequestException(
        'Only English and Mathematics learning paths are supported',
      );
    }
    const uid = new Types.ObjectId(userId);
    const placementProgress = await this.subjectProgressModel.findOne({
      userId: uid,
      subject: dto.subject,
    });
    if (placementProgress?.placementStatus !== 'completed') {
      throw new BadRequestException(
        `Complete the ${dto.subject} level selection before creating a learning path`,
      );
    }
    const language = dto.language || 'uz';

    const defaultModules = this.buildSubjectFallbackModules(dto.subject, dto.knowledgeLevel);
    const fallback = {
      aiEvaluationSummary: `Starting ${dto.subject} at ${dto.knowledgeLevel} level with focus on: ${dto.learningGoal}.`,
      modules: defaultModules,
    };

    const prompt = `Create a personalized learning roadmap for:
Subject: ${dto.subject}
Goal: ${dto.learningGoal}
Current Level: ${dto.knowledgeLevel}
Return JSON: { aiEvaluationSummary: string, modules: [{ title: string, description: string, lessonTitle: string, objectives: string[] }] } with 6-8 progressive modules tailored to the exact subject.`;

    const { data, isMock } = await this.aiService.chatJson(
      'You are an expert curriculum architect for ZORVIX.',
      prompt,
      fallback,
      language,
    );

    const pathDoc = await this.pathModel.create({
      userId: uid,
      subject: dto.subject,
      learningGoal: dto.learningGoal,
      initialLevel: dto.knowledgeLevel,
      currentLevel: dto.knowledgeLevel,
      language,
      aiEvaluationSummary: data.aiEvaluationSummary || fallback.aiEvaluationSummary,
      progressPercent: 0,
    });

    const modules = data.modules?.length ? data.modules : defaultModules;
    const createdModules: any[] = [];
    const createdLessons: any[] = [];

    for (let i = 0; i < modules.length; i++) {
      const m = modules[i];
      const modDoc = await this.moduleModel.create({
        learningPathId: pathDoc._id,
        userId: uid,
        title: m.title,
        description: m.description,
        order: i + 1,
        isUnlocked: i === 0,
        isCompleted: false,
      });
      createdModules.push(modDoc);

      const lessonDoc = await this.lessonModel.create({
        learningPathId: pathDoc._id,
        moduleId: modDoc._id,
        userId: uid,
        subject: dto.subject,
        title: m.lessonTitle || m.title,
        order: i + 1,
        difficulty: dto.knowledgeLevel,
        language,
        objectives: m.objectives || [`Understand ${m.title}`],
        isUnlocked: i === 0,
      });
      createdLessons.push(lessonDoc);
    }

    return {
      learningPath: pathDoc,
      modules: createdModules,
      lessons: createdLessons,
      isMock,
    };
  }

  private buildSubjectFallbackModules(subject: string, level: KnowledgeLevel) {
    const s = subject.toLowerCase();
    if (s.includes('frontend')) {
      return [
        { title: 'HTML Fundamentals', description: 'Semantic tags and document structure', lessonTitle: 'Semantic HTML5 & Accessibility', objectives: ['Write semantic HTML', 'Structure forms and landmarks'] },
        { title: 'CSS & Responsive Design', description: 'Flexbox, Grid, and mobile-first layouts', lessonTitle: 'Modern CSS Layouts with Flexbox & Grid', objectives: ['Build responsive grids', 'Use CSS variables'] },
        { title: 'JavaScript Basics & ES6+', description: 'Variables, functions, arrays, and async/await', lessonTitle: 'JavaScript ES6+ Core Concepts', objectives: ['Use arrow functions and destructuring', 'Handle promises'] },
        { title: 'DOM Manipulation', description: 'Events, state updates, and browser APIs', lessonTitle: 'Interactive DOM & Event Handling', objectives: ['Attach event listeners', 'Update DOM dynamically'] },
        { title: 'React Fundamentals', description: 'Components, props, hooks, and routing', lessonTitle: 'Building Components with React & Hooks', objectives: ['Manage state with useState', 'Handle side effects'] },
        { title: 'API Integration & Real Projects', description: 'Fetching data and deploying apps', lessonTitle: 'REST API Integration in React', objectives: ['Fetch and display API data', 'Handle loading and errors'] },
      ];
    }
    return [
      { title: `${subject} Foundations`, description: `Core concepts at ${level} level`, lessonTitle: `Introduction to ${subject}`, objectives: [`Understand core ${subject} principles`, 'Identify key terminology'] },
      { title: `${subject} Core Techniques`, description: 'Essential methods and workflows', lessonTitle: `Core ${subject} Workflows`, objectives: ['Apply foundational techniques', 'Analyze real examples'] },
      { title: `Practical ${subject}`, description: 'Hands-on exercises and problem solving', lessonTitle: `Hands-on Practice in ${subject}`, objectives: ['Solve guided exercises', 'Debug common mistakes'] },
      { title: `Intermediate ${subject}`, description: 'Deeper patterns and best practices', lessonTitle: `Best Practices in ${subject}`, objectives: ['Structure clean solutions', 'Evaluate trade-offs'] },
      { title: `Applied ${subject} Project`, description: 'Capstone mini-project', lessonTitle: `Building Your First ${subject} Project`, objectives: ['Plan a small project', 'Present outcomes'] },
    ];
  }

  async getUserPaths(userId: string) {
    return this.pathModel
      .find({
        userId: new Types.ObjectId(userId),
        subject: { $in: LEARNING_SUBJECTS },
      })
      .sort({ createdAt: -1 });
  }

  async getPathDetails(userId: string, pathId: string) {
    const path = await this.pathModel.findOne({
      _id: new Types.ObjectId(pathId),
      userId: new Types.ObjectId(userId),
      subject: { $in: LEARNING_SUBJECTS },
    });
    if (!path) throw new NotFoundException('Learning path not found');

    const [modules, lessons, progressList] = await Promise.all([
      this.moduleModel.find({ learningPathId: path._id }).sort({ order: 1 }),
      this.lessonModel.find({ learningPathId: path._id }).sort({ order: 1 }),
      this.progressModel.find({ learningPathId: path._id, userId: new Types.ObjectId(userId) }),
    ]);

    const progressMap = new Map(progressList.map((p) => [p.lessonId.toString(), p]));
    const lessonsWithProgress = lessons.map((l) => ({
      ...l.toObject(),
      progress: progressMap.get(l._id.toString()) || { status: 'not_started', timeSpentMinutes: 0 },
    }));

    return { path, modules, lessons: lessonsWithProgress };
  }
}
