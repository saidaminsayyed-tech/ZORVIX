import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { getVercelOrigin } from '../../common/utils/vercel-url';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.get<string>('GOOGLE_CLIENT_ID') || 'not-configured',
      clientSecret: configService.get<string>('GOOGLE_CLIENT_SECRET') || 'not-configured',
      callbackURL:
        configService.get<string>('GOOGLE_CALLBACK_URL') ||
        `${getVercelOrigin(configService) || 'http://localhost:4000'}/api/auth/google/callback`,
      scope: ['email', 'profile'],
      prompt: 'select_account',
      accessType: 'online',
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<any> {
    const { id, name, emails, photos } = profile;
    const user = {
      googleId: id,
      email: emails?.[0]?.value,
      fullName: [name?.givenName, name?.familyName].filter(Boolean).join(' ') || 'ZORVIX User',
      avatarUrl: photos?.[0]?.value || '',
    };
    done(null, user);
  }
}
