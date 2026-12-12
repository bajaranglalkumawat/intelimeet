export interface StoredFile {
  url: string;
  key: string;
  provider: string;
}

export interface StorageProvider {
  upload(file: { buffer: Buffer; originalname: string; mimetype: string }): Promise<StoredFile>;
  delete(key: string): Promise<void>;
}
