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
export declare class FileService extends BaseService {
    /**
     * Constructs the absolute URL to access a stored file in Storage.
     *
     * Supports:
     * - `getUrl('/api/storage/avatars/photo.png')`
     * - `getUrl('avatars', 'photo.png', { download: 1 })`
     * - `getUrl('chapters', 'ch-01/page-1.jpg')`
     * - `getUrl('chapters/ch-01/page-1.jpg', { download: 1 })`
     */
    getUrl(bucketOrPath: string, filenameOrQuery?: string | Record<string, any>, query?: Record<string, any>): string;
    /**
     * Uploads a file to a Storage bucket (optionally nested via `options.folder`) and returns its URL & metadata.
     *
     * @example
     * ```js
     * const uploaded = await padi.storage.upload('chapters', fileInput.files[0], { folder: 'chapter-01' });
     * await padi.table('pages').create({ image_url: uploaded.url });
     * ```
     */
    upload(bucket: string, file: any, options?: StorageUploadOptions): Promise<StorageUploadResult>;
    /**
     * Deletes a file (including nested subfolder paths) from a Storage bucket.
     */
    delete(bucket: string, filePath: string, options?: SendOptions): Promise<any>;
    /**
     * Lists files stored in Storage buckets (optionally filtered by subfolder via `options.folder`).
     */
    list(bucket?: string, search?: string, options?: StorageListOptions): Promise<any>;
}
export { FileService as StorageService };
//# sourceMappingURL=FileService.d.ts.map