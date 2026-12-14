import { Global, Module } from '@nestjs/common';
import { CloudinaryService } from './services/cloudinary.service';
import { RedisService } from './services/redis.service';

@Global()
@Module({
  providers: [CloudinaryService, RedisService],
  exports: [CloudinaryService, RedisService],
})
export class CommonModule {}
