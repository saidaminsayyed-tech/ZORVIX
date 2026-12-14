import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Challenge } from './schemas/challenge.schema';
import { ChallengeSubmission } from './schemas/challenge-submission.schema';
import { Achievement } from './schemas/achievement.schema';
import { StudentsService } from '../students/students.service';
import { AIService } from '../ai/ai.service';
import { ChallengeCategory, KnowledgeLevel } from '../common/enums/skillmap.enums';

const DEFAULT_CHALLENGES = [
  {
    title: 'Array Deduplication Sprint',
    description: 'Write or describe an O(n) algorithm to remove duplicates while preserving order.',
    category: ChallengeCategory.CODE_CHALLENGE,
    frequency: 'daily',
    difficulty: KnowledgeLevel.BEGINNER,
    xpReward: 60,
    badgeName: 'Code Sprinter',
    starterPrompt: 'Given [3, 1, 3, 2, 1], return [3, 1, 2].',
  },
  {
    title: 'Bridge Crossing Logic Puzzle',
    description: 'Four travelers need to cross a bridge at night with one torch in minimum time.',
    category: ChallengeCategory.LOGIC_BATTLE,
    frequency: 'daily',
    difficulty: KnowledgeLevel.ELEMENTARY,
    xpReward: 50,
    badgeName: 'Logic Tactician',
    starterPrompt: 'Times: 1, 2, 5, 10 minutes. Max 2 people at once. Find minimum total minutes.',
  },
  {
    title: 'Eco-Campus Micro-App Concept',
    description: 'Design a 3-feature mobile app concept that reduces paper or energy waste at school.',
    category: ChallengeCategory.CREATIVE_MISSION,
    frequency: 'weekly',
    difficulty: KnowledgeLevel.BEGINNER,
    xpReward: 100,
    badgeName: 'Creative Visionary',
    starterPrompt: 'Include target user, core loop, and impact metric.',
  },
  {
    title: 'Probability & Growth Quest',
    description: 'Calculate compound weekly skill growth if you improve by 5% each week for 8 weeks.',
    category: ChallengeCategory.MATH_QUEST,
    frequency: 'daily',
    difficulty: KnowledgeLevel.ELEMENTARY,
    xpReward: 55,
    badgeName: 'Math Explorer',
    starterPrompt: 'Explain both the formula and final multiplier.',
  },
  {
    title: 'Debug the Slow Checkout Flow',
    description: 'Identify 3 bottlenecks in a multi-step checkout form and propose UX + API fixes.',
    category: ChallengeCategory.PROBLEM_SOLVING,
    frequency: 'weekly',
    difficulty: KnowledgeLevel.INTERMEDIATE,
    xpReward: 120,
    badgeName: 'Problem Solver',
    starterPrompt: 'Address latency, validation, and user trust.',
  },
  {
    title: 'AI Study Buddy Feature Pitch',
    description: 'Propose an innovative feature that helps students retain difficult concepts longer.',
    category: ChallengeCategory.INNOVATION_CHALLENGE,
    frequency: 'weekly',
    difficulty: KnowledgeLevel.INTERMEDIATE,
    xpReward: 110,
    badgeName: 'Innovator',
    starterPrompt: 'Describe the problem, mechanism, and how you would measure learning.',
  },
  {
    title: 'Web Security Essentials Check',
    description: 'Explain why storing JWTs, hashing passwords, and validating inputs matter.',
    category: ChallengeCategory.KNOWLEDGE_CHALLENGE,
    frequency: 'daily',
    difficulty: KnowledgeLevel.BEGINNER,
    xpReward: 50,
    badgeName: 'Knowledge Guardian',
    starterPrompt: 'Give one concrete example for each.',
  },
];

@Injectable()
export class ChallengesService implements OnModuleInit {
  constructor(
    @InjectModel(Challenge.name) private readonly challengeModel: Model<Challenge>,
    @InjectModel(ChallengeSubmission.name) private readonly submissionModel: Model<ChallengeSubmission>,
    @InjectModel(Achievement.name) private readonly achievementModel: Model<Achievement>,
    private readonly studentsService: StudentsService,
    private readonly aiService: AIService,
  ) {}

  async onModuleInit() {
    const count = await this.challengeModel.countDocuments();
    if (count === 0) {
      await this.challengeModel.insertMany(DEFAULT_CHALLENGES);
    }
  }

  async findAll(frequency?: string, category?: string) {
    const filter: any = { isActive: true };
    if (frequency) filter.frequency = frequency;
    if (category) filter.category = category;
    return this.challengeModel.find(filter).sort({ frequency: 1, xpReward: -1 });
  }

  async submitSolution(userId: string, challengeId: string, solutionText: string, language = 'uz') {
    const uid = new Types.ObjectId(userId);
    const challenge = await this.challengeModel.findById(challengeId);
    if (!challenge) throw new NotFoundException('Challenge not found');

    const fallback = {
      score: solutionText.trim().length > 25 ? 85 : 65,
      aiFeedback:
        'Well-structured response! You addressed the core problem clearly. Consider adding edge-case examples for an even stronger solution.',
    };

    const { data } = await this.aiService.chatJson(
      'Evaluate this student challenge submission fairly and encouragingly.',
      `Challenge: ${challenge.title} (${challenge.category})\nPrompt: ${challenge.description}\nStudent solution: ${solutionText}\nReturn JSON: { score: number (0-100), aiFeedback: string }`,
      fallback,
      language,
    );

    const xpAwarded = Math.round((challenge.xpReward * (data.score || 75)) / 100);
    const submission = await this.submissionModel.create({
      challengeId: challenge._id,
      userId: uid,
      solutionText,
      score: data.score,
      xpAwarded,
      aiFeedback: data.aiFeedback,
      isCompleted: true,
    });

    await this.studentsService.addXp(userId, xpAwarded);
    await this.studentsService.recordSkillProgress(userId, 'Problem Solving', 5, xpAwarded);

    if (challenge.badgeName) {
      await this.achievementModel.updateOne(
        { userId: uid, code: `challenge-${challenge.category}` },
        {
          $setOnInsert: {
            userId: uid,
            code: `challenge-${challenge.category}`,
            title: challenge.badgeName,
            description: `Completed ${challenge.category}: ${challenge.title}`,
            icon: 'Trophy',
            xpBonus: 25,
          },
        },
        { upsert: true },
      );
    }

    return submission;
  }

  async getHistoryAndAchievements(userId: string) {
    const uid = new Types.ObjectId(userId);
    const [submissions, achievements] = await Promise.all([
      this.submissionModel.find({ userId: uid }).populate('challengeId').sort({ createdAt: -1 }),
      this.achievementModel.find({ userId: uid }).sort({ createdAt: -1 }),
    ]);
    const bestScore = submissions.reduce((max, s) => Math.max(max, s.score), 0);
    return {
      submissions,
      achievements,
      personalRecords: {
        totalCompleted: submissions.length,
        bestScore,
        totalXpFromChallenges: submissions.reduce((sum, s) => sum + s.xpAwarded, 0),
      },
    };
  }
}
