import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CloudinaryProvider } from './cloudinary.provider';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryImageStorageAdapter } from '../infrastructure/cloudinary/cloudinary-image-storage.adapter';
import { IMAGE_STORAGE_TOKEN } from '../domain/constants/injection-tokens';

@Module({
  imports: [ConfigModule],
  providers: [
    CloudinaryProvider,
    CloudinaryService,
    {
      provide: IMAGE_STORAGE_TOKEN,
      useClass: CloudinaryImageStorageAdapter,
    },
  ],
  exports: [CloudinaryService, IMAGE_STORAGE_TOKEN],
})
export class CloudinaryModule {}
