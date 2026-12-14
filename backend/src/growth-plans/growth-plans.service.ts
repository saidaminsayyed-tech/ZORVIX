import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GrowthPlan } from './schemas/growth-plan.schema';
import { GrowthTask } from './schemas/growth-task.schema';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { AssessmentAttempt } from '../assessments/schemas/assessment-attempt.schema';
import { AIService } from '../ai/ai.service';

@Injectable()
export class GrowthPlansService {
  constructor(
    @InjectModel(GrowthPlan.name) private readonly planModel: Model<GrowthPlan>,
    @InjectModel(GrowthTask.name) private readonly taskModel: Model<GrowthTask>,
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    @InjectModel(AssessmentAttempt.name) private readonly attemptModel: Model<AssessmentAttempt>,
    private readonly aiService: AIService,
  ) {}

  async generatePlan(userId: string, focusArea?: string, language = 'uz') {
    const uid = new Types.ObjectId(userId);
    const [profile, attempts] = await Promise.all([
      this.profileModel.findOne({ userId: uid }),
      this.attemptModel.find({ userId: uid }).sort({ createdAt: -1 }).limit(5),
    ]);

    const area = focusArea || profile?.selectedCareer || profile?.selectedInterests?.[0] || 'Full Stack Development';
    const weakTopics = Array.from(new Set(attempts.flatMap((a) => a.weakTopics))).slice(0, 4);

    const fallback = {
      title: `${area} — Personal Development Roadmap`,
      dailyGoals: [
        `Study 1 core lesson in ${area} (30 mins)`,
        'Complete 1 interactive exercise or coding drill',
      ],
      weeklyGoals: [
        'Pass 2 lesson assessments with >= 80%',
        'Complete 1 AI Voice Interview session',
        weakTopics.length ? `Review weak topic: ${weakTopics[0]}` : 'Participate in 1 Daily Challenge',
      ],
      monthlyTargets: [
        `Build and publish 1 portfolio project in ${area}`,
        'Reach next knowledge level milestone',
      ],
      projectRecommendations: [`Mini ${area} Portfolio App`, `${area} Case Study`],
      milestones: ['Foundations Complete', 'First Assessment Passed', 'Portfolio Project Published'],
    };

    const { data, isMock } = await this.aiService.chatJson(
      'Generate a practical, adaptive Personal Development Roadmap for a student.',
      `Focus: ${area}, Level: ${profile?.knowledgeLevel || 'Beginner'}, Weak topics: ${weakTopics.join(', ') || 'None'}.
Return JSON: { title, dailyGoals: string[], weeklyGoals: string[], monthlyTargets: string[], projectRecommendations: string[], milestones: string[] }`,
      fallback,
      language,
    );

    await this.planModel.updateMany({ userId: uid }, { $set: { isActive: false } });
    const plan = await this.planModel.create({
      userId: uid,
      focusArea: area,
      ...data,
      isActive: true,
    });

    const tasksToCreate = [
      ...(data.dailyGoals || []).map((t) => ({ growthPlanId: plan._id, userId: uid, title: t, horizon: 'daily' })),
      ...(data.weeklyGoals || []).map((t) => ({ growthPlanId: plan._id, userId: uid, title: t, horizon: 'weekly' })),
      ...(data.monthlyTargets || []).map((t) => ({ growthPlanId: plan._id, userId: uid, title: t, horizon: 'monthly' })),
    ];
    const tasks = await this.taskModel.insertMany(tasksToCreate);

    return { plan, tasks, isMock };
  }

  async getActivePlan(userId: string) {
    const uid = new Types.ObjectId(userId);
    const plans = await this.planModel.find({ userId: uid }).sort({ createdAt: -1 }).limit(10);
    const active = plans.find((p) => p.isActive) || plans[0] || null;
    const tasks = active
      ? await this.taskModel.find({ growthPlanId: active._id }).sort({ createdAt: 1 })
      : [];
    return { activePlan: active, tasks, history: plans };
  }

  async addTask(userId: string, planId: string, title: string, horizon: 'daily' | 'weekly' | 'monthly' | 'personal' = 'personal') {
    const plan = await this.planModel.findOne({ _id: new Types.ObjectId(planId), userId: new Types.ObjectId(userId) });
    if (!plan) throw new NotFoundException('Growth plan not found');
    return this.taskModel.create({
      growthPlanId: plan._id,
      userId: new Types.ObjectId(userId),
      title,
      horizon,
    });
  }

  async toggleTask(userId: string, taskId: string) {
    const task = await this.taskModel.findOne({ _id: new Types.ObjectId(taskId), userId: new Types.ObjectId(userId) });
    if (!task) throw new NotFoundException('Task not found');
    task.isCompleted = !task.isCompleted;
    return task.save();
  }

  async deleteTask(userId: string, taskId: string) {
    const task = await this.taskModel.findOneAndDelete({ _id: new Types.ObjectId(taskId), userId: new Types.ObjectId(userId) });
    if (!task) throw new NotFoundException('Task not found');
    return { message: 'Task deleted' };
  }
}
