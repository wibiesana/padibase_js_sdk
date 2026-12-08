import { BaseService } from './BaseService.js';
export class FunctionService extends BaseService {
    /**
     * Invoke a server-side JS function (`/api/fn/{*path}`).
     */
    async invoke(path, options = {}) {
        const cleanPath = (path || '').replace(/^\/+/, '');
        return this.client.send(`/api/fn/${cleanPath}`, options);
    }
    /**
     * List all server-side JS functions (Superuser only).
     */
    async list(options = {}) {
        return this.client.send('/api/functions', {
            method: 'GET',
            ...options,
        });
    }
    /**
     * Read a server-side JS function source & metadata (Superuser only).
     */
    async get(name, options = {}) {
        const cleanName = (name || '').replace(/^\/+/, '');
        return this.client.send(`/api/functions/${cleanName}`, {
            method: 'GET',
            ...options,
        });
    }
    /**
     * Save or create a server-side JS function file (Superuser only).
     */
    async save(name, code, options = {}) {
        const cleanName = (name || '').replace(/^\/+/, '');
        return this.client.send(`/api/functions/${cleanName}`, {
            method: 'PUT',
            body: { code },
            ...options,
        });
    }
    /**
     * Delete a server-side JS function file (Superuser only).
     */
    async delete(name, options = {}) {
        const cleanName = (name || '').replace(/^\/+/, '');
        await this.client.send(`/api/functions/${cleanName}`, {
            method: 'DELETE',
            ...options,
        });
        return true;
    }
    /**
     * Regenerate `padi_functions/padibase.d.ts` and `AGENTS.md` (Superuser only).
     */
    async syncTypes(options = {}) {
        return this.client.send('/api/functions/sync-types', {
            method: 'POST',
            ...options,
        });
    }
}
//# sourceMappingURL=FunctionService.js.map