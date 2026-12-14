import { ConfigService } from '@nestjs/config';

export function getVercelOrigin(configService: ConfigService): string | undefined {
  const domain =
    configService.get<string>('VERCEL_PROJECT_PRODUCTION_URL') ||
    configService.get<string>('VERCEL_URL');
  return domain ? `https://${domain}` : undefined;
}
