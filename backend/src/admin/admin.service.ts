import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User } from '../users/schemas/user.schema';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { Interest } from '../interests/schemas/interest.schema';
import { CareerCategory } from '../careers/schemas/career-category.schema';
import { Lesson } from '../lessons/schemas/lesson.schema';
import { LessonProgress } from '../lessons/schemas/lesson-progress.schema';
import { Assessment } from '../assessments/schemas/assessment.schema';
import { Question } from '../assessments/schemas/question.schema';
import { AssessmentAttempt } from '../assessments/schemas/assessment-attempt.schema';
import { Project } from '../projects/schemas/project.schema';
import { Challenge } from '../challenges/schemas/challenge.schema';
import { AdminLog } from './schemas/admin-log.schema';
import { AIService } from '../ai/ai.service';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    @InjectModel(Interest.name) private readonly interestModel: Model<Interest>,
    @InjectModel(CareerCategory.name) private readonly careerModel: Model<CareerCategory>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<Lesson>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgress>,
    @InjectModel(Assessment.name) private readonly assessmentModel: Model<Assessment>,
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    @InjectModel(AssessmentAttempt.name) private readonly attemptModel: Model<AssessmentAttempt>,
    @InjectModel(Project.name) private readonly projectModel: Model<Project>,
    @InjectModel(Challenge.name) private readonly challengeModel: Model<Challenge>,
    @InjectModel(AdminLog.name) private readonly logModel: Model<AdminLog>,
    private readonly aiService: AIService,
  ) {}

  private async recordLog(adminId: string, action: string, targetType: string, targetId = '', metadata: Record<string, any> = {}) {
    await this.logModel.create({
      adminId: new Types.ObjectId(adminId),
      action,
      targetType,
      targetId,
      metadata,
    });
  }

  async getOverview() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalUsers,
      activeUsers,
      totalLessons,
      completedLessons,
      totalProjects,
      completedTests,
      totalChallenges,
      dailyRegistrations,
      monthlyRegistrations,
      aiUsage,
    ] = await Promise.all([
      this.userModel.countDocuments(),
      this.userModel.countDocuments({ isActive: true, isSuspended: false }),
      this.lessonModel.countDocuments(),
      this.progressModel.countDocuments({ status: 'completed' }),
      this.projectModel.countDocuments(),
      this.attemptModel.countDocuments(),
      this.challengeModel.countDocuments(),
      this.userModel.countDocuments({ createdAt: { $gte: startOfDay } }),
      this.userModel.countDocuments({ createdAt: { $gte: startOfMonth } }),
      this.aiService.getUsageStats(),
    ]);

    return {
      totalUsers,
      activeUsers,
      totalLessons,
      completedLessons,
      totalProjects,
      completedTests,
      totalChallenges,
      dailyRegistrations,
      monthlyRegistrations,
      aiUsage,
    };
  }

  async listUsers(search?: string, role?: string, page = 1, limit = 20) {
    const filter: any = {};
    if (role) filter.role = role;
    if (search && search.trim()) {
      filter.$or = [
        { fullName: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } },
      ];
    }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.userModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      this.userModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async listStudents(search?: string) {
    const users = await this.userModel
      .find({
        role: 'STUDENT',
        ...(search ? { $or: [{ fullName: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] } : {}),
      })
      .sort({ createdAt: -1 })
      .limit(50);
    const profiles = await this.profileModel.find({ userId: { $in: users.map((u) => u._id) } });
    const profMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
    return users.map((u) => ({
      ...u.toObject(),
      profile: profMap.get(u._id.toString()) || null,
    }));
  }

  async toggleUserStatus(adminId: string, targetUserId: string, isSuspended: boolean) {
    const user = await this.userModel.findByIdAndUpdate(
      targetUserId,
      { $set: { isSuspended, isActive: !isSuspended } },
      { new: true },
    );
    if (!user) throw new NotFoundException('User not found');
    await this.recordLog(adminId, isSuspended ? 'SUSPEND_USER' : 'ACTIVATE_USER', 'User', targetUserId);
    return user;
  }

  async deleteUser(adminId: string, targetUserId: string) {
    if (adminId === targetUserId) {
      throw new NotFoundException('The configured admin account cannot be deleted');
    }
    const user = await this.userModel.findById(targetUserId);
    if (!user) throw new NotFoundException('User not found');
    if (user.role === 'ADMIN') {
      throw new NotFoundException('Admin accounts cannot be deleted');
    }

    await Promise.all([
      this.profileModel.deleteMany({ userId: user._id }),
      this.progressModel.deleteMany({ userId: user._id }),
      this.attemptModel.deleteMany({ userId: user._id }),
      this.projectModel.deleteMany({ userId: user._id }),
      this.userModel.findByIdAndDelete(targetUserId),
    ]);
    await this.recordLog(adminId, 'DELETE_USER', 'User', targetUserId, { email: user.email });
    return { message: 'Account deleted successfully' };
  }

  async listCategories() {
    return this.interestModel.find().sort({ name: 1 });
  }

  async createCategory(adminId: string, dto: { name: string; description?: string; icon?: string }) {
    const slug = dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = await this.interestModel.create({ ...dto, slug, isActive: true });
    await this.recordLog(adminId, 'CREATE_CATEGORY', 'Interest', created._id.toString());
    return created;
  }

  async listCareers() {
    return this.careerModel.find().sort({ title: 1 });
  }

  async createCareer(adminId: string, dto: any) {
    const slug = (dto.slug || dto.title).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = await this.careerModel.create({ ...dto, slug });
    await this.recordLog(adminId, 'CREATE_CAREER', 'CareerCategory', created._id.toString());
    return created;
  }

  async listLessonTemplates() {
    return this.lessonModel.find().sort({ createdAt: -1 }).limit(50);
  }

  async createLessonTemplate(adminId: string, dto: any) {
    const created = await this.lessonModel.create({ ...dto, isTemplate: true, isUnlocked: true });
    await this.recordLog(adminId, 'CREATE_LESSON_TEMPLATE', 'Lesson', created._id.toString());
    return created;
  }

  async listAssessmentsAndQuestions() {
    const [assessments, questions] = await Promise.all([
      this.assessmentModel.find().sort({ createdAt: -1 }).limit(30),
      this.questionModel.find().sort({ createdAt: -1 }).limit(50),
    ]);
    return { assessments, questions };
  }

  async listChallenges() {
    return this.challengeModel.find().sort({ createdAt: -1 });
  }

  async createChallenge(adminId: string, dto: any) {
    const created = await this.challengeModel.create(dto);
    await this.recordLog(adminId, 'CREATE_CHALLENGE', 'Challenge', created._id.toString());
    return created;
  }

  async listProjects() {
    return this.projectModel.find().populate('userId', 'fullName email').sort({ createdAt: -1 }).limit(50);
  }

  async getLogs() {
    return this.logModel.find().populate('adminId', 'fullName email').sort({ createdAt: -1 }).limit(100);
  }
}
