import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { S3Client, DeleteObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import cloudinary from 'cloudinary';
import { env } from '../../config/env.js';
import { FileUploadError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import type { StorageProvider, StoredFile } from './StorageService.js';

class LocalDevStorage implements StorageProvider {
  async upload(file: { buffer: Buffer; originalname: string; mimetype: string }): Promise<StoredFile> {
    const key = `local/${randomUUID()}-${encodeURIComponent(file.originalname)}`;
    return { url: `/files/${key}`, key, provider: 'local-dev' };
  }

  async delete(): Promise<void> {}
}

class CloudinaryStorage implements StorageProvider {
  constructor() {
    cloudinary.v2.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }

  async upload(file: { buffer: Buffer; originalname: string; mimetype: string }): Promise<StoredFile> {
    const resourceType = file.mimetype.startsWith('image/') ? 'image' : 'raw';
    const extension = extname(file.originalname);
    const safeExtension = /^\.[a-zA-Z0-9]{1,10}$/.test(extension) ? extension : '';
    const publicId = `intellmeet/${randomUUID()}${resourceType === 'raw' ? safeExtension : ''}`;
    const result = await new Promise<cloudinary.UploadApiResponse>((resolve, reject) => {
      const upload = cloudinary.v2.uploader.upload_stream(
        { resource_type: resourceType, public_id: publicId, overwrite: false },
        (error, response) => {
          if (error) reject(error);
          else if (!response) reject(new Error('Cloudinary returned no upload result'));
          else resolve(response);
        },
      );
      upload.end(file.buffer);
    });
    return {
      url: result.secure_url,
      key: `${resourceType}:${result.public_id}`,
      provider: 'cloudinary',
    };
  }

  async delete(key: string): Promise<void> {
    const separator = key.indexOf(':');
    const resourceType = key.slice(0, separator);
    const publicId = key.slice(separator + 1);
    if (separator < 1 || !['image', 'raw', 'video'].includes(resourceType) || !publicId) {
      throw new FileUploadError('Invalid Cloudinary storage key');
    }
    const result = await cloudinary.v2.uploader.destroy(publicId, { resource_type: resourceType });
    if (!['ok', 'not found'].includes(result.result)) {
      throw new Error(`Cloudinary delete failed: ${result.result}`);
    }
  }
}

class S3Storage implements StorageProvider {
  private readonly client = new S3Client({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
  });

  async upload(file: { buffer: Buffer; originalname: string; mimetype: string }): Promise<StoredFile> {
    const key = `intellmeet/${randomUUID()}/${encodeURIComponent(file.originalname)}`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: env.AWS_BUCKET_NAME,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        ContentLength: file.buffer.length,
      }),
    );
    const host = env.AWS_REGION === 'us-east-1' ? 'https://s3.amazonaws.com' : `https://s3.${env.AWS_REGION}.amazonaws.com`;
    const url = `${host}/${encodeURIComponent(env.AWS_BUCKET_NAME)}/${key.split('/').map(encodeURIComponent).join('/')}`;
    return { url, key, provider: 's3' };
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: env.AWS_BUCKET_NAME, Key: key }));
  }
}

let storageProvider: StorageProvider | undefined;

export function getStorage(): StorageProvider {
  if (storageProvider) return storageProvider;
  if (env.STORAGE_PROVIDER === 'cloudinary') {
    const configured = env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET;
    if (configured) {
      storageProvider = new CloudinaryStorage();
      return storageProvider;
    }
  } else if (env.STORAGE_PROVIDER === 's3') {
    const configured = env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY && env.AWS_BUCKET_NAME;
    if (configured) {
      storageProvider = new S3Storage();
      return storageProvider;
    }
  }

  if (env.NODE_ENV === 'production') {
    throw new Error(`Storage provider "${env.STORAGE_PROVIDER}" is not fully configured`);
  }
  logger.warn({ event: 'local_dev_storage_enabled', provider: env.STORAGE_PROVIDER });
  storageProvider = new LocalDevStorage();
  return storageProvider;
}

export function assertSafeFile(file: Express.Multer.File) {
  const allowed = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ];
  if (!allowed.includes(file.mimetype)) {
    throw new FileUploadError('File type is not allowed');
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new FileUploadError('File exceeds 25MB limit');
  }
}
