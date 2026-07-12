import { Injectable, OnModuleInit } from '@nestjs/common';
import * as Minio from 'minio';

@Injectable()
export class MinioService implements OnModuleInit {
  private minioClient: Minio.Client;
  private bucketName = 'assets';
  private isMinioAvailable = false;

  async onModuleInit() {
    try {
      this.minioClient = new Minio.Client({
        endPoint: process.env.MINIO_ENDPOINT || 'localhost',
        port: parseInt(process.env.MINIO_PORT || '9000'),
        useSSL: process.env.MINIO_USE_SSL === 'true',
        accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
        secretKey: process.env.MINIO_SECRET_KEY || 'minioadminpassword',
      });

      // Verify connection by checking or creating the bucket
      const exists = await this.minioClient.bucketExists(this.bucketName);
      if (!exists) {
        await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
      }
      this.isMinioAvailable = true;
      console.log('Successfully connected to MinIO and verified "assets" bucket.');
    } catch (error) {
      console.warn(
        `WARNING: MinIO is not available (Error: ${error.message}). File uploads will use local URL stubs.`,
      );
      this.isMinioAvailable = false;
    }
  }

  async uploadFile(file: Express.Multer.File): Promise<string> {
    const filename = `${Date.now()}-${file.originalname}`;
    if (this.isMinioAvailable) {
      try {
        await this.minioClient.putObject(
          this.bucketName,
          filename,
          file.buffer,
          file.size,
          { 'Content-Type': file.mimetype },
        );
        // Return a mock S3 download URL
        const endpoint = process.env.MINIO_ENDPOINT || 'localhost';
        const port = process.env.MINIO_PORT || '9000';
        return `http://${endpoint}:${port}/${this.bucketName}/${filename}`;
      } catch (err) {
        console.error('Failed to upload file to MinIO:', err.message);
      }
    }
    // Mock upload URL fallback
    return `/mock-uploads/${filename}`;
  }
}
