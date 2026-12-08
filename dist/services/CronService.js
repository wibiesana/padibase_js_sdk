import { BaseService } from './BaseService.js';
export class CronService extends BaseService {
    /**
     * List all scheduled cron jobs (Superuser only).
     */
    async list(options = {}) {
        return this.client.send('/api/cron/jobs', {
            method: 'GET',
            ...options,
        });
    }
    /**
     * Create a new scheduled cron job (Superuser only).
     */
    async create(data, options = {}) {
        return this.client.send('/api/cron/jobs', {
            method: 'POST',
            body: data,
            ...options,
        });
    }
    /**
     * Update an existing cron job by ID (Superuser only).
     */
    async update(id, data, options = {}) {
        return this.client.send(`/api/cron/jobs/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: data,
            ...options,
        });
    }
    /**
     * Delete a cron job by ID (Superuser only).
     */
    async delete(id, options = {}) {
        await this.client.send(`/api/cron/jobs/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            ...options,
        });
        return true;
    }
    /**
     * Immediately trigger manual execution of a cron job (Superuser only).
     */
    async run(id, options = {}) {
        return this.client.send(`/api/cron/jobs/${encodeURIComponent(id)}/run`, {
            method: 'POST',
            ...options,
        });
    }
}
//# sourceMappingURL=CronService.js.map