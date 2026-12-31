import { BaseService } from './BaseService.js';
import type { SendOptions } from '../types.js';

export interface StorageUploadResult {
  uploaded: boolean;
  bucket: string;
  folder?: string;
  filename: string;
  original_name?: string;
  key: string;
  path: string;
  url: string;
  size: number;
  mime: string;
  [key: string]: any;
}

export interface StorageUploadOptions extends SendOptions {
  /** Optional nested subfolder inside the bucket (e.g. 'chapter-01' or 'manga/ch-01'). */
  folder?: string;
}

export interface StorageListOptions extends SendOptions {
  /** Optional nested subfolder prefix to filter listed files (e.g. 'chapter-01'). */
  folder?: string;
}

function encodePathSegments(path: string): string {
  return path
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter((seg) => seg.length > 0)
    .map(encodeURIComponent)
    .join('/');
}

export class FileService extends BaseService {
  /**
   * Constructs the absolute URL to access a stored file in Storage.
   *
   * Supports:
   * - `getUrl('/api/storage/avatars/photo.png')`
   * - `getUrl('avatars', 'photo.png', { download: 1 })`
   * - `getUrl('chapters', 'ch-01/page-1.jpg')`
   * - `getUrl('chapters/ch-01/page-1.jpg', { download: 1 })`
   */
  getUrl(
    bucketOrPath: string,
    filenameOrQuery?: string | Record<string, any>,
    query?: Record<string, any>
  ): string {
    const first = (bucketOrPath || '').trim();

    // Direct path or full URL: getUrl('/api/storage/avatars/pic.png', { download: 1 })
    if (
      first.startsWith('http://') ||
      first.startsWith('https://') ||
      first.startsWith('/api/storage/')
    ) {
      const q = typeof filenameOrQuery === 'object' ? filenameOrQuery : query;
      return this.client.buildUrl(first, q);
    }

    // Storage bucket + file path form: getUrl('chapters', 'ch-01/page-1.jpg', query)
    if (typeof filenameOrQuery === 'string') {
      const path = `/api/storage/${encodeURIComponent(first)}/${encodePathSegments(filenameOrQuery)}`;
      return this.client.buildUrl(path, query);
    }

    const q = typeof filenameOrQuery === 'object' ? filenameOrQuery : query;

    // Shorthand 'bucket/path/to/filename'
    if (first.includes('/')) {
      const [bucket, ...rest] = first.split('/');
      const fname = encodePathSegments(rest.join('/'));
      const path = `/api/storage/${encodeURIComponent(bucket)}/${fname}`;
      return this.client.buildUrl(path, q);
    }

    return this.client.buildUrl(`/api/storage/${encodeURIComponent(first)}`, q);
  }

  /**
   * Uploads a file to a Storage bucket (optionally nested via `options.folder`) and returns its URL & metadata.
   *
   * @example
   * ```js
   * const uploaded = await padi.storage.upload('chapters', fileInput.files[0], { folder: 'chapter-01' });
   * await padi.table('pages').create({ image_url: uploaded.url });
   * ```
   */
  async upload(
    bucket: string,
    file: any,
    options: StorageUploadOptions = {}
  ): Promise<StorageUploadResult> {
    const { folder, ...sendOptions } = options;
    let body: any;

    if (typeof FormData !== 'undefined' && file instanceof FormData) {
      body = file;
    } else if (typeof FormData !== 'undefined') {
      body = new FormData();
      body.append('file', file);
    } else {
      body = file;
    }

    const query: Record<string, any> = { ...(sendOptions.query || {}) };
    if (folder && folder.trim()) {
      query.folder = folder.trim();
    }

    const res = await this.client.send<StorageUploadResult>(
      `/api/storage/${encodeURIComponent(bucket || 'uploads')}`,
      {
        method: 'POST',
        body,
        ...sendOptions,
        ...(Object.keys(query).length > 0 ? { query } : {}),
      }
    );

    if (res && typeof res === 'object' && typeof res.url === 'string') {
      res.path = res.path || res.url;
      res.url = this.client.buildUrl(res.url);
    }

    return res;
  }

  /**
   * Deletes a file (including nested subfolder paths) from a Storage bucket.
   */
  async delete(bucket: string, filePath: string, options: SendOptions = {}): Promise<any> {
    return this.client.send(
      `/api/storage/${encodeURIComponent(bucket)}/${encodePathSegments(filePath)}`,
      {
        method: 'DELETE',
        ...options,
      }
    );
  }

  /**
   * Lists files stored in Storage buckets (optionally filtered by subfolder via `options.folder`).
   */
  async list(bucket?: string, search?: string, options: StorageListOptions = {}): Promise<any> {
    const { folder, ...sendOptions } = options;
    const query: Record<string, any> = { ...(sendOptions.query || {}) };
    if (bucket) query.bucket = bucket;
    if (folder && folder.trim()) query.folder = folder.trim();
    if (search) query.search = search;
    return this.client.send('/api/storage', {
      method: 'GET',
      ...sendOptions,
      query,
    });
  }
}

export { FileService as StorageService };
