import { BaseService } from './BaseService.js';
export class FileService extends BaseService {
    /**
     * Constructs the absolute URL to access a stored file in Storage.
     *
     * Supports:
     * - `getUrl('/api/storage/avatars/photo.png')`
     * - `getUrl('avatars', 'photo.png', { download: 1 })`
     * - `getUrl('avatars/photo.png', { download: 1 })`
     */
    getUrl(bucketOrPath, filenameOrQuery, query) {
        const first = (bucketOrPath || '').trim();
        // Direct path or full URL: getUrl('/api/storage/avatars/pic.png', { download: 1 })
        if (first.startsWith('http://') ||
            first.startsWith('https://') ||
            first.startsWith('/api/storage/')) {
            const q = typeof filenameOrQuery === 'object' ? filenameOrQuery : query;
            return this.client.buildUrl(first, q);
        }
        // Storage bucket + filename form: getUrl('avatars', 'photo.png', query)
        if (typeof filenameOrQuery === 'string') {
            const path = `/api/storage/${encodeURIComponent(first)}/${encodeURIComponent(filenameOrQuery)}`;
            return this.client.buildUrl(path, query);
        }
        const q = typeof filenameOrQuery === 'object' ? filenameOrQuery : query;
        // Shorthand 'bucket/filename'
        if (first.includes('/')) {
            const [bucket, ...rest] = first.split('/');
            const fname = rest.join('/');
            const path = `/api/storage/${encodeURIComponent(bucket)}/${encodeURIComponent(fname)}`;
            return this.client.buildUrl(path, q);
        }
        return this.client.buildUrl(`/api/storage/${encodeURIComponent(first)}`, q);
    }
    /**
     * Uploads a file to a Storage bucket and returns its URL & metadata so you can save the link in any table column.
     *
     * @example
     * ```js
     * const uploaded = await padi.storage.upload('avatars', fileInput.files[0]);
     * await padi.table('users').update(userId, { avatar_url: uploaded.url });
     * ```
     */
    async upload(bucket, file, options = {}) {
        let body;
        if (typeof FormData !== 'undefined' && file instanceof FormData) {
            body = file;
        }
        else if (typeof FormData !== 'undefined') {
            body = new FormData();
            body.append('file', file);
        }
        else {
            body = file;
        }
        const res = await this.client.send(`/api/storage/${encodeURIComponent(bucket || 'uploads')}`, {
            method: 'POST',
            body,
            ...options,
        });
        if (res && typeof res === 'object' && typeof res.url === 'string') {
            res.path = res.path || res.url;
            res.url = this.client.buildUrl(res.url);
        }
        return res;
    }
    /**
     * Deletes a file from a Storage bucket.
     */
    async delete(bucket, filename, options = {}) {
        return this.client.send(`/api/storage/${encodeURIComponent(bucket)}/${encodeURIComponent(filename)}`, {
            method: 'DELETE',
            ...options,
        });
    }
    /**
     * Lists files stored in Storage buckets.
     */
    async list(bucket, search, options = {}) {
        const query = { ...(options.query || {}) };
        if (bucket)
            query.bucket = bucket;
        if (search)
            query.search = search;
        return this.client.send('/api/storage', {
            method: 'GET',
            ...options,
            query,
        });
    }
}
export { FileService as StorageService };
//# sourceMappingURL=FileService.js.map