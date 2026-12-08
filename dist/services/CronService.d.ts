import { BaseService } from './BaseService.js';
import type { SendOptions, CronJobModel, CronJobCreateParams, CronJobUpdateParams, CronExecutionResult } from '../types.js';
export declare class CronService extends BaseService {
    /**
     * List all scheduled cron jobs (Superuser only).
     */
    list(options?: SendOptions): Promise<{
        items: CronJobModel[];
        [key: string]: any;
    }>;
    /**
     * Create a new scheduled cron job (Superuser only).
     */
    create(data: CronJobCreateParams, options?: SendOptions): Promise<CronJobModel>;
    /**
     * Update an existing cron job by ID (Superuser only).
     */
    update(id: string, data: CronJobUpdateParams, options?: SendOptions): Promise<CronJobModel>;
    /**
     * Delete a cron job by ID (Superuser only).
     */
    delete(id: string, options?: SendOptions): Promise<boolean>;
    /**
     * Immediately trigger manual execution of a cron job (Superuser only).
     */
    run(id: string, options?: SendOptions): Promise<CronExecutionResult>;
}
//# sourceMappingURL=CronService.d.ts.map