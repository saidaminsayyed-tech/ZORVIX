import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SkillBattle } from './schemas/skill-battle.schema';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { User } from '../users/schemas/user.schema';
import { StudentsService } from '../students/students.service';

@Injectable()
export class SkillBattleService implements OnModuleInit {
  constructor(
    @InjectModel(SkillBattle.name) private readonly battleModel: Model<SkillBattle>,
    @InjectModel(StudentProfile.name) private readonly profileModel: Model<StudentProfile>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly studentsService: StudentsService,
  ) {}

  async onModuleInit() {
    const count = await this.battleModel.countDocuments();
    if (count === 0) {
      await this.battleModel.insertMany([
        {
          title: 'Weekly Frontend & UI Arena',
          skillCategory: 'Programming',
          battleType: 'weekly',
          xpPrize: 150,
          isActive: true,
        },
        {
          title: 'Daily Logic & Analytical Sprint',
          skillCategory: 'Analytical Thinking',
          battleType: 'daily',
          xpPrize: 80,
          isActive: true,
        },
      ]);
    }
  }

  async listBattles() {
    return this.battleModel.find({ isActive: true }).sort({ createdAt: -1 });
  }

  async createFriendChallenge(userId: string, title: string, skillCategory: string) {
    return this.battleModel.create({
      title,
      skillCategory,
      battleType: 'friend',
      createdBy: new Types.ObjectId(userId),
      xpPrize: 100,
      participants: [{ userId: new Types.ObjectId(userId), score: 0 }],
    });
  }

  async joinAndSubmitScore(userId: string, battleId: string, score: number) {
    const battle = await this.battleModel.findById(battleId);
    if (!battle) throw new NotFoundException('Skill battle not found');

    const uid = new Types.ObjectId(userId);
    const existing = battle.participants.find((p) => p.userId.toString() === userId);
    if (existing) {
      existing.score = Math.max(existing.score, score);
      existing.completedAt = new Date();
    } else {
      battle.participants.push({ userId: uid, score, completedAt: new Date() });
    }
    await battle.save();

    const xpEarned = Math.round((battle.xpPrize * Math.min(100, score)) / 100);
    await this.studentsService.addXp(userId, xpEarned);
    return { battle, xpEarned };
  }

  async getLeaderboard(limit = 20) {
    // Respect opt-in privacy: only students with participateInSkillBattle = true appear
    const optedIn = await this.profileModel
      .find({ participateInSkillBattle: true })
      .sort({ xpPoints: -1 })
      .limit(limit);

    const userIds = optedIn.map((p) => p.userId);
    const users = await this.userModel.find({ _id: { $in: userIds }, isActive: true, isSuspended: false });
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    return optedIn
      .filter((p) => userMap.has(p.userId.toString()))
      .map((p, index) => {
        const u = userMap.get(p.userId.toString())!;
        return {
          rank: index + 1,
          fullName: p.isMinorMode ? `Learner #${u._id.toString().slice(-4)}` : u.fullName,
          avatarUrl: p.isMinorMode ? '' : u.avatarUrl,
          level: p.level,
          xpPoints: p.xpPoints,
          selectedCareer: p.selectedCareer || 'Explorer',
        };
      });
  }
}
