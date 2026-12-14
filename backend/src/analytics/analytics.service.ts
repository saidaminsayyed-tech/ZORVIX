import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { SkillResult } from '../students/schemas/skill-result.schema';
import { LessonProgress } from '../lessons/schemas/lesson-progress.schema';
import { Lesson } from '../lessons/schemas/lesson.schema';
import { LearningPath } from '../learning/schemas/learning-path.schema';
import { AssessmentAttempt } from '../assessments/schemas/assessment-attempt.schema';
import { VoiceInterview } from '../voice-interview/schemas/voice-interview.schema';
import { Project } from '../projects/schemas/project.schema';
import { ChallengeSubmission } from '../challenges/schemas/challenge-submission.schema';
import { Challenge } from '../challenges/schemas/challenge.schema';
import { GrowthTask } from '../growth-plans/schemas/growth-task.schema';
import { SKILL_CATEGORIES } from '../common/enums/skillmap.enums';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    @InjectModel(SkillResult.name) private readonly skillResultModel: Model<SkillResult>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgress>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<Lesson>,
    @InjectModel(LearningPath.name) private readonly pathModel: Model<LearningPath>,
    @InjectModel(AssessmentAttempt.name) private readonly attemptModel: Model<AssessmentAttempt>,
    @InjectModel(VoiceInterview.name) private readonly interviewModel: Model<VoiceInterview>,
    @InjectModel(Project.name) private readonly projectModel: Model<Project>,
    @InjectModel(ChallengeSubmission.name) private readonly submissionModel: Model<ChallengeSubmission>,
    @InjectModel(Challenge.name) private readonly challengeModel: Model<Challenge>,
    @InjectModel(GrowthTask.name) private readonly growthTaskModel: Model<GrowthTask>,
  ) {}

  async getStudentProgress(userId: string) {
    const uid = new Types.ObjectId(userId);
    const [
      profile,
      skillResults,
      lessonProgresses,
      totalLessons,
      paths,
      attempts,
      interviews,
      projects,
      challengeSubmissions,
      dailyChallenges,
      weeklyTasks,
    ] = await Promise.all([
      this.profileModel.findOne({ userId: uid }),
      this.skillResultModel.find({ userId: uid }),
      this.progressModel.find({ userId: uid }),
      this.lessonModel.countDocuments({ userId: uid }),
      this.pathModel.find({ userId: uid }).sort({ updatedAt: -1 }),
      this.attemptModel.find({ userId: uid }).sort({ createdAt: -1 }).limit(20),
      this.interviewModel.find({ userId: uid, status: 'completed' }).sort({ createdAt: -1 }).limit(10),
      this.projectModel.find({ userId: uid }).sort({ createdAt: -1 }),
      this.submissionModel.find({ userId: uid }).sort({ createdAt: -1 }),
      this.challengeModel.find({ isActive: true, frequency: 'daily' }).limit(3),
      this.growthTaskModel.find({ userId: uid }).limit(6),
    ]);

    const completedLessons = lessonProgresses.filter((p) => p.status === 'completed').length;
    const totalMinutes = lessonProgresses.reduce((sum, p) => sum + (p.timeSpentMinutes || 0), 0);
    const avgTestScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.scorePercent, 0) / attempts.length)
        : 0;

    const skillMap = new Map(skillResults.map((s) => [s.category, s.score]));
    const skillRadar = SKILL_CATEGORIES.map((category) => ({
      category,
      score: skillMap.get(category) || 0,
    }));

    // Build actual recent test score series (no invented numbers)
    const testTrend = [...attempts]
      .reverse()
      .slice(-8)
      .map((a, idx) => ({
        label: `Test ${idx + 1}`,
        score: a.scorePercent,
        date: (a as any).createdAt ? new Date((a as any).createdAt).toISOString().slice(0, 10) : '',
      }));

    return {
      profile: profile || {
        knowledgeLevel: 'Beginner',
        xpPoints: 0,
        level: 1,
        selectedCareer: '',
        selectedInterests: [],
      },
      summary: {
        completedLessons,
        totalLessons,
        avgTestScore,
        totalTests: attempts.length,
        completedInterviews: interviews.length,
        projectsCount: projects.length,
        completedChallenges: challengeSubmissions.length,
        learningHours: Number((totalMinutes / 60).toFixed(1)),
      },
      activePath: paths[0] || null,
      skillRadar,
      testTrend,
      recentAttempts: attempts.slice(0, 5),
      recentInterviews: interviews.slice(0, 5),
      dailyChallenges,
      weeklyGoals: weeklyTasks,
    };
  }
}
