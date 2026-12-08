import { BaseService } from './BaseService.js';
import type { SendOptions, FunctionMeta, FunctionSource } from '../types.js';
export declare class FunctionService extends BaseService {
    /**
     * Invoke a server-side JS function (`/api/fn/{*path}`).
     */
    invoke<T = any>(path: string, options?: SendOptions): Promise<T>;
    /**
     * List all server-side JS functions (Superuser only).
     */
    list(options?: SendOptions): Promise<{
        items: FunctionMeta[];
        [key: string]: any;
    }>;
    /**
     * Read a server-side JS function source & metadata (Superuser only).
     */
    get(name: string, options?: SendOptions): Promise<FunctionSource>;
    /**
     * Save or create a server-side JS function file (Superuser only).
     */
    save(name: string, code: string, options?: SendOptions): Promise<FunctionMeta>;
    /**
     * Delete a server-side JS function file (Superuser only).
     */
    delete(name: string, options?: SendOptions): Promise<boolean>;
    /**
     * Regenerate `padi_functions/padibase.d.ts` and `AGENTS.md` (Superuser only).
     */
    syncTypes(options?: SendOptions): Promise<any>;
}
//# sourceMappingURL=FunctionService.d.ts.map