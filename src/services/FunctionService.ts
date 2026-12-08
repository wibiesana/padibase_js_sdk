import { BaseService } from './BaseService.js';
import type { SendOptions, FunctionMeta, FunctionSource } from '../types.js';

export class FunctionService extends BaseService {
  /**
   * Invoke a server-side JS function (`/api/fn/{*path}`).
   */
  async invoke<T = any>(path: string, options: SendOptions = {}): Promise<T> {
    const cleanPath = (path || '').replace(/^\/+/, '');
    return this.client.send<T>(`/api/fn/${cleanPath}`, options);
  }

  /**
   * List all server-side JS functions (Superuser only).
   */
  async list(options: SendOptions = {}): Promise<{ items: FunctionMeta[]; [key: string]: any }> {
    return this.client.send('/api/functions', {
      method: 'GET',
      ...options,
    });
  }

  /**
   * Read a server-side JS function source & metadata (Superuser only).
   */
  async get(name: string, options: SendOptions = {}): Promise<FunctionSource> {
    const cleanName = (name || '').replace(/^\/+/, '');
    return this.client.send<FunctionSource>(`/api/functions/${cleanName}`, {
      method: 'GET',
      ...options,
    });
  }

  /**
   * Save or create a server-side JS function file (Superuser only).
   */
  async save(name: string, code: string, options: SendOptions = {}): Promise<FunctionMeta> {
    const cleanName = (name || '').replace(/^\/+/, '');
    return this.client.send<FunctionMeta>(`/api/functions/${cleanName}`, {
      method: 'PUT',
      body: { code },
      ...options,
    });
  }

  /**
   * Delete a server-side JS function file (Superuser only).
   */
  async delete(name: string, options: SendOptions = {}): Promise<boolean> {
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
  async syncTypes(options: SendOptions = {}): Promise<any> {
    return this.client.send('/api/functions/sync-types', {
      method: 'POST',
      ...options,
    });
  }
}
