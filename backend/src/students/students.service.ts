import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StudentProfile } from './schemas/student-profile.schema';
import { SkillResult } from './schemas/skill-result.schema';
import { LessonProgress } from '../lessons/schemas/lesson-progress.schema';
import { AssessmentAttempt } from '../assessments/schemas/assessment-attempt.schema';
import { Project } from '../projects/schemas/project.schema';
import { VoiceInterview } from '../voice-interview/schemas/voice-interview.schema';
import { AIService } from '../ai/ai.service';
import { KnowledgeLevel, SKILL_CATEGORIES } from '../common/enums/skillmap.enums';

@Injectable()
export class StudentsService {
  constructor(
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    @InjectModel(SkillResult.name) private readonly skillResultModel: Model<SkillResult>,
    @InjectModel(LessonProgress.name) private readonly lessonProgressModel: Model<LessonProgress>,
    @InjectModel(AssessmentAttempt.name) private readonly attemptModel: Model<AssessmentAttempt>,
    @InjectModel(Project.name) private readonly projectModel: Model<Project>,
    @InjectModel(VoiceInterview.name) private readonly interviewModel: Model<VoiceInterview>,
    private readonly aiService: AIService,
  ) {}

  async getOrCreateProfile(userId: string): Promise<StudentProfile> {
    let profile = await this.profileModel.findOne({ userId: new Types.ObjectId(userId) });
    if (!profile) {
      profile = await this.profileModel.create({ userId: new Types.ObjectId(userId) });
    }
    return profile;
  }

  async updateProfile(
    userId: string,
    updates: Partial<{
      bio: string;
      selectedCareer: string;
      knowledgeLevel: KnowledgeLevel;
      participateInSkillBattle: boolean;
      publicPortfolioEnabled: boolean;
      isMinorMode: boolean;
    }>,
  ): Promise<StudentProfile> {
    const profile = await this.profileModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $set: updates },
      { new: true, upsert: true },
    );
    if (!profile) throw new NotFoundException('Student profile not found');
    return profile;
  }

  async addXp(userId: string, xp: number): Promise<StudentProfile> {
    const profile = await this.getOrCreateProfile(userId);
    profile.xpPoints += xp;
    profile.level = Math.max(1, Math.floor(profile.xpPoints / 250) + 1);
    await profile.save();
    return profile;
  }

  async getSkillUniverse(userId: string) {
    const existing = await this.skillResultModel.find({ userId: new Types.ObjectId(userId) });
    const map = new Map(existing.map((s) => [s.category, s]));
    const skills = SKILL_CATEGORIES.map((category) => {
      const found = map.get(category);
      return {
        category,
        score: found ? found.score : 0,
        xpEarned: found ? found.xpEarned : 0,
        history: found ? found.history : [],
      };
    });
    const sorted = [...skills].sort((a, b) => b.score - a.score);
    return {
      skills,
      strongestSkills: sorted.filter((s) => s.score > 0).slice(0, 3).map((s) => s.category),
      skillsToDevelop: sorted.slice(-3).map((s) => s.category),
    };
  }

  async recordSkillProgress(userId: string, category: string, deltaScore: number, xpEarned = 10) {
    const uid = new Types.ObjectId(userId);
    const existing = await this.skillResultModel.findOne({ userId: uid, category });
    const today = new Date().toISOString().slice(0, 10);
    if (!existing) {
      const score = Math.min(100, Math.max(0, deltaScore));
      return this.skillResultModel.create({
        userId: uid,
        category,
        score,
        xpEarned,
        history: [{ date: today, score }],
      });
    }
    existing.score = Math.min(100, Math.max(0, existing.score + deltaScore));
    existing.xpEarned += xpEarned;
    existing.history.push({ date: today, score: existing.score });
    return existing.save();
  }

  async analyzeTalent(userId: string, language = 'uz') {
    const uid = new Types.ObjectId(userId);
    const [profile, completedLessons, attempts, projects, interviews] = await Promise.all([
      this.getOrCreateProfile(userId),
      this.lessonProgressModel.countDocuments({ userId: uid, status: 'completed' }),
      this.attemptModel.find({ userId: uid }).sort({ createdAt: -1 }).limit(10),
      this.projectModel.find({ userId: uid }).limit(10),
      this.interviewModel.find({ userId: uid, status: 'completed' }).limit(5),
    ]);

    const avgTestScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + a.scorePercent, 0) / attempts.length)
        : 0;
    const weakTopics = Array.from(new Set(attempts.flatMap((a) => a.weakTopics))).slice(0, 5);
    const projectTechs = Array.from(new Set(projects.flatMap((p) => p.technologies))).slice(0, 8);
    const interviewAvg =
      interviews.length > 0
        ? Math.round(
            interviews.reduce((sum, i) => sum + (i.report?.overallScore || 0), 0) / interviews.length,
          )
        : 0;

    const fallback = {
      strongestSkills:
        projectTechs.length > 0
          ? projectTechs.slice(0, 3)
          : profile.selectedInterests.slice(0, 3).length > 0
            ? profile.selectedInterests.slice(0, 3)
            : ['Problem Solving', 'Curiosity'],
      skillsToImprove:
        weakTopics.length > 0 ? weakTopics : ['Practical Application', 'System Thinking'],
      currentLevel: profile.knowledgeLevel,
      recommendedFields:
        profile.selectedInterests.length > 0
          ? profile.selectedInterests.slice(0, 3)
          : ['Web Development', 'Artificial Intelligence'],
      potentialDirections: [
        profile.selectedCareer || 'Full Stack Developer',
        'AI Engineer',
        'Product Builder',
      ],
      personalizedSuggestions: [
        `Complete ${Math.max(1, 3 - completedLessons)} more core lessons to strengthen foundations.`,
        avgTestScore > 0
          ? `Your average test score is ${avgTestScore}%. Focus on weak topics through targeted practice.`
          : 'Take your first lesson assessment to benchmark your current knowledge.',
        'Build a small portfolio project to apply what you have learned.',
      ],
    };

    const prompt = `Analyze this student's learning data and produce a supportive, exploratory Talent Profile.
Never present assessments as permanent judgments about intelligence or ability.
Data:
- Interests: ${profile.selectedInterests.join(', ') || 'None yet'}
- Current Knowledge Level: ${profile.knowledgeLevel}
- Completed Lessons: ${completedLessons}
- Average Test Score: ${avgTestScore}%
- Weak Topics: ${weakTopics.join(', ') || 'None'}
- Projects (${projects.length}): ${projectTechs.join(', ') || 'None'}
- Voice Interviews (${interviews.length}), Avg Score: ${interviewAvg}%

Return JSON with keys: strongestSkills (string[]), skillsToImprove (string[]), currentLevel (string), recommendedFields (string[]), potentialDirections (string[]), personalizedSuggestions (string[]).`;

    const { data, isMock } = await this.aiService.chatJson(
      'You are ZORVIX AI Talent Analyst. Be encouraging, objective, and exploratory.',
      prompt,
      fallback,
      language,
    );

    profile.talentProfile = {
      ...data,
      disclaimer:
        'Exploratory AI guidance based on your current activity — not a permanent judgment about intelligence or ability.',
      updatedAt: new Date(),
    };
    await profile.save();

    return {
      talentProfile: profile.talentProfile,
      metrics: {
        completedLessons,
        avgTestScore,
        projectsCount: projects.length,
        interviewsCount: interviews.length,
        interviewAvg,
      },
      isMock,
    };
  }
}
