import { BaseAuthStore } from './stores/BaseAuthStore.js';
import { LocalAuthStore } from './stores/LocalAuthStore.js';
import { ClientResponseError } from './ClientResponseError.js';
import { buildUrl } from './utils/url.js';
import { RecordService } from './services/RecordService.js';
import { FileService } from './services/FileService.js';
import { RealtimeService } from './services/RealtimeService.js';
import { AuthService } from './services/AuthService.js';
import { AdminService } from './services/AdminService.js';
import { CollectionService } from './services/CollectionService.js';
import { CronService } from './services/CronService.js';
import { FunctionService } from './services/FunctionService.js';
import type {
  SendOptions,
  RecordModel,
  TransactionOperation,
  TransactionResult,
  BeforeRequestHook,
  AfterResponseHook,
  OnErrorHook,
} from './types.js';

export interface PadiBaseConfig {
  authStore?: BaseAuthStore;
  autoRealtime?: boolean;
  customFetch?: typeof fetch;
  /**
   * Automatically unwrap `RESPONSE_FORMAT=full` envelopes (`{ success, item, meta, debug }`).
   * Defaults to `true` for convenience & backwards compatibility.
   * Set `false` to receive raw envelopes, or inspect `padi.lastMeta` / `padi.lastDebug`.
   */
  unwrap?: boolean;
  /** Global hook executed before every HTTP request (sync or async). */
  beforeRequest?: BeforeRequestHook;
  /** Global hook executed after every successful HTTP response (sync or async). */
  afterResponse?: AfterResponseHook;
  /** Global hook executed when a request fails before throwing `ClientResponseError` (sync or async). */
  onError?: OnErrorHook;
}

/**
 * PadiBase Client - High-performance BaaS SDK
 *
 * @example
 * ```ts
 * import PadiBase from 'padibase';
 *
 * const padi = new PadiBase('http://127.0.0.1:8085');
 *
 * // Table CRUD
 * const posts = await padi.table('posts').getList(1, 20);
 *
 * // Direct Auth shortcut
 * await padi.auth.login('user@example.com', 'password123');
 *
 * // Realtime auto-subscriptions
 * padi.table('posts').subscribe('*', (e) => {
 *   console.log(e.action, e.record);
 * });
 *
 * // Direct HTTP Methods
 * const data = await padi.get('/api/health');
 * const res = await padi.post('/api/posts', { title: 'Hello' });
 *
 * // Atomic Database Batch / Transactions
 * await padi.transaction([
 *   { action: 'create', collection: 'posts', data: { title: 'First' } },
 *   { action: 'create', collection: 'posts', data: { title: 'Second' } }
 * ]);
 * ```
 */
export class PadiBase {
  baseUrl: string;
  authStore: BaseAuthStore;
  customFetch?: typeof fetch;
  unwrap: boolean;
  beforeRequest?: BeforeRequestHook;
  afterResponse?: AfterResponseHook;
  onError?: OnErrorHook;
  /** Pagination/metadata from the most recent JSON envelope response (`RESPONSE_FORMAT=full`). */
  lastMeta?: any;
  /** Debug payload from the most recent JSON envelope response (in `development` mode). */
  lastDebug?: any;

  readonly storage: FileService;
  readonly files: FileService;
  readonly realtime: RealtimeService;
  readonly auth: AuthService;
  readonly admins: AdminService;
  readonly collections: CollectionService;
  readonly tables: CollectionService;
  readonly cron: CronService;
  readonly functions: FunctionService;

  private recordServices: Map<string, RecordService<any>> = new Map();

  constructor(baseUrl: string = 'http://127.0.0.1:8085', config: PadiBaseConfig = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.authStore = config.authStore || new LocalAuthStore();
    this.customFetch = config.customFetch;
    this.unwrap = config.unwrap ?? true;
    this.beforeRequest = config.beforeRequest;
    this.afterResponse = config.afterResponse;
    this.onError = config.onError;

    this.storage = new FileService(this);
    this.files = this.storage;
    this.realtime = new RealtimeService(this);
    this.auth = new AuthService(this);
    this.admins = new AdminService(this);
    this.collections = new CollectionService(this);
    this.tables = this.collections;
    this.cron = new CronService(this);
    this.functions = new FunctionService(this);

    if (config.autoRealtime !== undefined) {
      this.realtime.autoConnect = config.autoRealtime;
    }
  }

  /**
   * Returns a cached or new RecordService for the specified table.
   *
   * @param name Table name (e.g. 'users', 'posts', 'siswa')
   */
  table<T = RecordModel>(name: string): RecordService<T> {
    const cleanName = (name || '').trim();
    if (!this.recordServices.has(cleanName)) {
      this.recordServices.set(cleanName, new RecordService<T>(this, cleanName));
    }
    return this.recordServices.get(cleanName)!;
  }

  /**
   * Alias for table(name)
   */
  from<T = RecordModel>(name: string): RecordService<T> {
    return this.table<T>(name);
  }

  /**
   * Builds absolute URL with optional query parameters
   */
  buildUrl(path: string = '', query?: Record<string, any>): string {
    return buildUrl(this.baseUrl, path, query);
  }

  /**
   * Checks backend health
   */
  async health(): Promise<{ status: string; [key: string]: any }> {
    return this.get('/api/health');
  }

  /**
   * Executes multiple operations atomically inside a single DB transaction.
   * If any step fails, the entire batch rolls back.
   *
   * @example
   * ```ts
   * const res = await padi.transaction([
   *   { action: 'create', collection: 'posts', data: { title: 'First' } },
   *   { action: 'update', collection: 'users', id: 'u_1', data: { score: 100 } }
   * ]);
   * ```
   */
  async transaction(
    operations: TransactionOperation[],
    options: SendOptions = {}
  ): Promise<TransactionResult> {
    return this.send<TransactionResult>('/api/transactions', {
      method: 'POST',
      body: { operations },
      ...options,
    });
  }

  /**
   * Alias for transaction()
   */
  async batch(
    operations: TransactionOperation[],
    options: SendOptions = {}
  ): Promise<TransactionResult> {
    return this.transaction(operations, options);
  }

  /**
   * Executes a parameterized custom SQL query (Admin Superuser only).
   *
   * @example
   * ```ts
   * const res = await padi.sql('SELECT * FROM users WHERE status = ?', ['active']);
   * console.log(res.items);
   * ```
   */
  async sql<T = any>(
    query: string,
    params: any[] | Record<string, any> = [],
    options: SendOptions = {}
  ): Promise<{ items: T[]; totalItems: number; [key: string]: any }> {
    return this.send('/api/sql', {
      method: 'POST',
      body: { sql: query, params },
      ...options,
    });
  }

  /**
   * Calls a server-side JS function (`/api/fn/{*path}`), or a custom route if the path starts with `/api/`.
   *
   * @example
   * ```ts
   * const stats = await padi.custom('stats/dashboard', { method: 'GET' });
   * const customRoute = await padi.custom('/api/stats/dashboard', { method: 'GET' });
   * ```
   */
  async custom<T = any>(endpointPath: string, options: SendOptions = {}): Promise<T> {
    const trimmed = (endpointPath || '').trim();
    if (trimmed.startsWith('/api/') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return this.send<T>(trimmed, options);
    }
    return this.functions.invoke<T>(trimmed, options);
  }

  /**
   * Alias for custom()
   */
  async endpoint<T = any>(endpointPath: string, options: SendOptions = {}): Promise<T> {
    return this.custom<T>(endpointPath, options);
  }

  /**
   * Calls a server-side JS function (`/api/fn/{*path}`).
   */
  async fn<T = any>(functionPath: string, options: SendOptions = {}): Promise<T> {
    return this.functions.invoke<T>(functionPath, options);
  }

  // ==========================================
  // Direct HTTP Methods
  // ==========================================

  /**
   * Sends a GET request
   */
  async get<T = any>(path: string, options: SendOptions = {}): Promise<T> {
    return this.send<T>(path, { ...options, method: 'GET' });
  }

  /**
   * Sends a POST request
   */
  async post<T = any>(path: string, body?: any, options: SendOptions = {}): Promise<T> {
    return this.send<T>(path, { ...options, method: 'POST', body });
  }

  /**
   * Sends a PUT request
   */
  async put<T = any>(path: string, body?: any, options: SendOptions = {}): Promise<T> {
    return this.send<T>(path, { ...options, method: 'PUT', body });
  }

  /**
   * Sends a PATCH request
   */
  async patch<T = any>(path: string, body?: any, options: SendOptions = {}): Promise<T> {
    return this.send<T>(path, { ...options, method: 'PATCH', body });
  }

  /**
   * Sends a DELETE request
   */
  async delete<T = any>(path: string, options: SendOptions = {}): Promise<T> {
    return this.send<T>(path, { ...options, method: 'DELETE' });
  }

  /**
   * Centralized HTTP request dispatcher
   */
  async send<T = any>(path: string, options: SendOptions = {}): Promise<T> {
    const method = (options.method || 'GET').toUpperCase();
    const query = options.query || options.params;
    let url = this.buildUrl(path, query);
    let finalMethod = method;

    const headers: Record<string, string> = {
      Accept: 'application/json, text/plain, */*',
      ...(options.headers || {}),
    };

    // Attach authorization bearer header if token is available
    if (this.authStore && this.authStore.token && !headers['Authorization'] && !headers['authorization']) {
      headers['Authorization'] = `Bearer ${this.authStore.token}`;
    }

    let requestOptions: SendOptions = options;
    if (this.beforeRequest) {
      const hookResult = await this.beforeRequest({
        path,
        url,
        method: finalMethod,
        headers,
        options: requestOptions,
      });
      if (hookResult && typeof hookResult === 'object') {
        if (hookResult.url) url = hookResult.url;
        if (hookResult.method) finalMethod = hookResult.method.toUpperCase();
        if (hookResult.headers) Object.assign(headers, hookResult.headers);
        if (hookResult.options) requestOptions = hookResult.options;
      }
    }

    let body = requestOptions.body;

    // Auto-serialize JSON body unless it's FormData, Blob, ArrayBuffer or URLSearchParams
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const isBlob = typeof Blob !== 'undefined' && body instanceof Blob;
    const isBuffer = typeof ArrayBuffer !== 'undefined' && (body instanceof ArrayBuffer || ArrayBuffer.isView(body));
    const isUrlParams = typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams;

    if (body !== undefined && body !== null && !isFormData && !isBlob && !isBuffer && !isUrlParams) {
      if (typeof body === 'object') {
        if (!headers['Content-Type'] && !headers['content-type']) {
          headers['Content-Type'] = 'application/json';
        }
        body = JSON.stringify(body);
      }
    }

    const fetchFunc = requestOptions.fetch || this.customFetch || fetch;

    let response: Response;
    try {
      response = await fetchFunc(url, {
        method: finalMethod,
        headers,
        body,
        signal: requestOptions.signal,
      });
    } catch (err: any) {
      const clientErr = new ClientResponseError({
        url,
        status: 0,
        data: {},
        isAbort: err?.name === 'AbortError',
        originalError: err,
        message: err?.message || 'Network request failed',
      });
      if (this.onError) {
        await this.onError({ path, url, method: finalMethod, error: clientErr });
      }
      throw clientErr;
    }

    if (response.status === 204) {
      this.lastMeta = undefined;
      this.lastDebug = undefined;
      if (this.afterResponse) {
        const modified = await this.afterResponse({
          path,
          url,
          method: finalMethod,
          status: response.status,
          headers: response.headers,
          raw: null,
          data: null,
        });
        if (modified !== undefined) return modified as T;
      }
      return null as any;
    }

    const contentType = response.headers.get('content-type') || '';
    let responseData: any;

    try {
      if (contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }
    } catch (parseErr) {
      responseData = null;
    }

    const isObj = Boolean(responseData && typeof responseData === 'object' && !Array.isArray(responseData));
    const envelopeMeta = isObj ? responseData.meta : undefined;
    const envelopeDebug = isObj ? responseData.debug : undefined;
    this.lastMeta = envelopeMeta;
    this.lastDebug = envelopeDebug;

    if (!response.ok) {
      const clientErr = new ClientResponseError({
        url,
        status: response.status,
        response: responseData,
        data: responseData,
        message:
          (isObj && responseData.message) ||
          `Failed request with status ${response.status}`,
      });
      if (this.onError) {
        await this.onError({ path, url, method: finalMethod, error: clientErr });
      }
      throw clientErr;
    }

    const shouldUnwrap = requestOptions.unwrap ?? this.unwrap;
    let finalData: any = responseData;
    if (
      shouldUnwrap &&
      isObj &&
      'item' in responseData &&
      (responseData.success === true || responseData.status === 'success')
    ) {
      if (
        Array.isArray(responseData.item) &&
        envelopeMeta &&
        typeof envelopeMeta === 'object' &&
        envelopeMeta.current_page !== undefined
      ) {
        finalData = {
          page: envelopeMeta.current_page,
          perPage: envelopeMeta.per_page,
          totalItems: envelopeMeta.total,
          totalPages: envelopeMeta.last_page,
          items: responseData.item,
        };
      } else {
        finalData = responseData.item;
      }
    }

    if (this.afterResponse) {
      const modified = await this.afterResponse({
        path,
        url,
        method: finalMethod,
        status: response.status,
        headers: response.headers,
        raw: responseData,
        data: finalData,
        meta: envelopeMeta,
        debug: envelopeDebug,
      });
      if (modified !== undefined) {
        return modified as T;
      }
    }

    return finalData as T;
  }
}
