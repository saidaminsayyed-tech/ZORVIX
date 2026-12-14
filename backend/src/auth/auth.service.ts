import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { UsersService } from '../users/users.service';
import { StudentProfile } from '../students/schemas/student-profile.schema';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import { AppLanguage, UserRole } from '../common/enums/skillmap.enums';

@Injectable()
export class AuthService {
  private readonly googleClient: OAuth2Client;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectModel(StudentProfile.name) private readonly studentProfileModel: Model<StudentProfile>,
  ) {
    this.googleClient = new OAuth2Client(this.configService.get<string>('GOOGLE_CLIENT_ID'));
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };
    const accessSecret =
      this.configService.get<string>('JWT_ACCESS_SECRET') || 'dev-access-secret-skillmap';
    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') || 'dev-refresh-secret-skillmap';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, { secret: accessSecret, expiresIn: '15m' }),
      this.jwtService.signAsync(payload, { secret: refreshSecret, expiresIn: '7d' }),
    ]);

    await this.usersService.setRefreshToken(userId, refreshToken);
    return { accessToken, refreshToken };
  }

  private async ensureStudentProfile(userId: string) {
    const existing = await this.studentProfileModel.findOne({ userId });
    if (!existing) {
      await this.studentProfileModel.create({ userId });
    }
  }

  async register(dto: RegisterDto) {
    throw new ForbiddenException('Public account registration is disabled. Use the configured admin Gmail.');
  }

  async login(dto: LoginDto) {
    throw new ForbiddenException('Admin dashboard access requires the configured Google account.');
  }

  async googleAuthUser(googleProfile: {
    googleId: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
  }) {
    if (!googleProfile.email) {
      throw new BadRequestException('Google account email is required');
    }

    const adminEmail = this.configService.get<string>('ADMIN_EMAIL')?.toLowerCase();
    const isConfiguredAdmin = googleProfile.email.toLowerCase() === adminEmail;

    let user = await this.usersService.findByEmail(googleProfile.email);
    if (!user) {
      user = await this.usersService.createUser({
        fullName: googleProfile.fullName,
        email: googleProfile.email.toLowerCase(),
        googleId: googleProfile.googleId,
        avatarUrl: googleProfile.avatarUrl || '',
        role: isConfiguredAdmin ? UserRole.ADMIN : UserRole.STUDENT,
        preferredLanguage: AppLanguage.UZ,
      });
      await this.ensureStudentProfile(user._id.toString());
    } else {
      if (user.isSuspended || !user.isActive) {
        throw new ForbiddenException('Your account is suspended or inactive');
      }
      if (isConfiguredAdmin && user.role !== UserRole.ADMIN) {
        user.role = UserRole.ADMIN;
      }
      if (!user.googleId) {
        user.googleId = googleProfile.googleId;
        if (!user.avatarUrl && googleProfile.avatarUrl) {
          user.avatarUrl = googleProfile.avatarUrl;
        }
        await user.save();
      }
    }

    const tokens = await this.generateTokens(user._id.toString(), user.email, user.role);
    return {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        preferredLanguage: user.preferredLanguage,
      },
      ...tokens,
    };
  }

  async verifyGoogleIdToken(credential: string) {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    if (!clientId) {
      throw new BadRequestException('Google OAuth is not configured on the server');
    }
    const ticket = await this.googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      throw new UnauthorizedException('Invalid Google credential');
    }
    return this.googleAuthUser({
      googleId: payload.sub,
      email: payload.email,
      fullName: payload.name || 'ZORVIX User',
      avatarUrl: payload.picture || '',
    });
  }

  async refreshTokens(refreshToken: string) {
    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') || 'dev-refresh-secret-skillmap';
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, { secret: refreshSecret });
      const user = await this.usersService.findById(payload.sub, true);
      if (!user || !user.refreshTokenHash) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!matches) {
        throw new UnauthorizedException('Refresh token mismatch');
      }
      return this.generateTokens(user._id.toString(), user.email, user.role);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string) {
    await this.usersService.setRefreshToken(userId, null);
    return { message: 'Logged out successfully' };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email, true);
    if (!user) {
      return { message: 'If an account exists, a recovery token has been generated.' };
    }
    const token = crypto.randomBytes(20).toString('hex');
    user.passwordResetToken = await bcrypt.hash(token, 10);
    user.passwordResetExpires = new Date(Date.now() + 3600 * 1000);
    await user.save();

    // In production, send via email provider; return masked info in dev
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    return {
      message: 'Password recovery initiated.',
      ...(isProd ? {} : { devResetToken: token }),
    };
  }

  async resetPassword(email: string, token: string, newPassword: string) {
    const user = await this.usersService.findByEmail(email, true);
    if (
      !user ||
      !user.passwordResetToken ||
      !user.passwordResetExpires ||
      user.passwordResetExpires < new Date()
    ) {
      throw new BadRequestException('Invalid or expired reset token');
    }
    const valid = await bcrypt.compare(token, user.passwordResetToken);
    if (!valid) {
      throw new BadRequestException('Invalid reset token');
    }
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return { message: 'Password updated successfully' };
  }
}
