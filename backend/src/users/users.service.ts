import { Injectable, NotFoundException, OnModuleInit, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User } from './schemas/user.schema';
import { AppLanguage, UserRole } from '../common/enums/skillmap.enums';
import { CloudinaryService } from '../common/services/cloudinary.service';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly configService: ConfigService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async onModuleInit() {
    await this.ensureConfiguredAdmin();
  }

  private async ensureConfiguredAdmin() {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');
    if (!adminEmail || !adminPassword) {
      return;
    }
    const normalizedAdminEmail = adminEmail.toLowerCase();
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    const existing = await this.userModel.findOne({ email: normalizedAdminEmail });
    if (!existing) {
      await this.userModel.create({
        fullName: 'ZORVIX Super Admin',
        email: normalizedAdminEmail,
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true,
        preferredLanguage: AppLanguage.UZ,
      });
      this.logger.log(`Configured ADMIN account ensured for ${normalizedAdminEmail}`);
    } else {
      await this.userModel.updateOne(
        { _id: existing._id },
        {
          $set: {
            role: UserRole.ADMIN,
            isActive: true,
            isSuspended: false,
            passwordHash,
          },
        },
      );
    }
  }

  async findByEmail(email: string, includeSecrets = false): Promise<User | null> {
    const query = this.userModel.findOne({ email: email.toLowerCase() });
    if (includeSecrets) {
      query.select('+passwordHash +refreshTokenHash +passwordResetToken +passwordResetExpires');
    }
    return query.exec();
  }

  async findById(id: string, includeSecrets = false): Promise<User | null> {
    const query = this.userModel.findById(id);
    if (includeSecrets) {
      query.select('+passwordHash +refreshTokenHash');
    }
    return query.exec();
  }

  async createUser(data: Partial<User>): Promise<User> {
    const user = new this.userModel(data);
    return user.save();
  }

  async updateProfile(
    userId: string,
    updates: { fullName?: string; preferredLanguage?: AppLanguage; avatarUrl?: string },
  ): Promise<User> {
    const user = await this.userModel.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true },
    );
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async uploadAvatar(userId: string, file: Express.Multer.File): Promise<User> {
    const uploaded = await this.cloudinaryService.uploadBuffer(
      file.buffer,
      file.originalname,
      'skillmap/avatars',
      'image',
    );
    return this.updateProfile(userId, { avatarUrl: uploaded.url });
  }

  async setRefreshToken(userId: string, refreshToken: string | null): Promise<void> {
    const hash = refreshToken ? await bcrypt.hash(refreshToken, 10) : null;
    await this.userModel.findByIdAndUpdate(userId, {
      $set: { refreshTokenHash: hash, lastLoginAt: new Date() },
    });
  }

  async deleteAccount(userId: string): Promise<void> {
    const user = await this.userModel.findByIdAndDelete(userId);
    if (!user) throw new NotFoundException('User not found');
  }
}
