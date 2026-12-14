import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import * as fs from 'fs';
import * as path from 'path';

export interface UploadResult {
  url: string;
  publicId: string;
  resourceType: string;
  bytes: number;
  isMock: boolean;
}

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly configured: boolean;

  constructor(private readonly configService: ConfigService) {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    this.configured = Boolean(cloudName && apiKey && apiSecret);
    if (this.configured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
    } else {
      this.logger.warn(
        'Cloudinary credentials not configured; using local development file storage fallback.',
      );
    }
  }

  isConfigured(): boolean {
    return this.configured;
  }

  async uploadBuffer(
    buffer: Buffer,
    filename: string,
    folder = 'skillmap',
    resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto',
  ): Promise<UploadResult> {
    if (this.configured) {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder, resource_type: resourceType },
          (error, result) => {
            if (error || !result) {
              return reject(error || new Error('Cloudinary upload failed'));
            }
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              resourceType: result.resource_type,
              bytes: result.bytes,
              isMock: false,
            });
          },
        );
        stream.end(buffer);
      });
    }

    // Development fallback: save to local uploads folder
    const uploadsDir = path.join(process.cwd(), 'uploads', folder);
    fs.mkdirSync(uploadsDir, { recursive: true });
    const safeName = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const targetPath = path.join(uploadsDir, safeName);
    fs.writeFileSync(targetPath, buffer);

    return {
      url: `/uploads/${folder}/${safeName}`,
      publicId: `local/${folder}/${safeName}`,
      resourceType: resourceType === 'auto' ? 'raw' : resourceType,
      bytes: buffer.length,
      isMock: true,
    };
  }

  async deleteFile(publicId: string, isMock = false): Promise<void> {
    if (!publicId) return;
    if (!isMock && this.configured) {
      await cloudinary.uploader.destroy(publicId).catch((err) => {
        this.logger.warn(`Failed to delete Cloudinary asset ${publicId}: ${err.message}`);
      });
      return;
    }
    if (publicId.startsWith('local/')) {
      const localPath = path.join(process.cwd(), 'uploads', publicId.replace('local/', ''));
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
    }
  }
}
