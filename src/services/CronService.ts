import { BaseService } from './BaseService.js';
import type {
  SendOptions,
  CronJobModel,
  CronJobCreateParams,
  CronJobUpdateParams,
  CronExecutionResult,
} from '../types.js';

export class CronService extends BaseService {
  /**
   * List all scheduled cron jobs (Superuser only).
   */
  async list(options: SendOptions = {}): Promise<{ items: CronJobModel[]; [key: string]: any }> {
    return this.client.send('/api/cron/jobs', {
      method: 'GET',
      ...options,
    });
  }

  /**
   * Create a new scheduled cron job (Superuser only).
   */
  async create(data: CronJobCreateParams, options: SendOptions = {}): Promise<CronJobModel> {
    return this.client.send<CronJobModel>('/api/cron/jobs', {
      method: 'POST',
      body: data,
      ...options,
    });
  }

  /**
   * Update an existing cron job by ID (Superuser only).
   */
  async update(
    id: string,
    data: CronJobUpdateParams,
    options: SendOptions = {}
  ): Promise<CronJobModel> {
    return this.client.send<CronJobModel>(`/api/cron/jobs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: data,
      ...options,
    });
  }

  /**
   * Delete a cron job by ID (Superuser only).
   */
  async delete(id: string, options: SendOptions = {}): Promise<boolean> {
    await this.client.send(`/api/cron/jobs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      ...options,
    });
    return true;
  }

  /**
   * Immediately trigger manual execution of a cron job (Superuser only).
   */
  async run(id: string, options: SendOptions = {}): Promise<CronExecutionResult> {
    return this.client.send<CronExecutionResult>(`/api/cron/jobs/${encodeURIComponent(id)}/run`, {
      method: 'POST',
      ...options,
    });
  }
}
