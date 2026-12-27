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
    baseUrl;
    authStore;
    customFetch;
    unwrap;
    beforeRequest;
    afterResponse;
    onError;
    /** Pagination/metadata from the most recent JSON envelope response (`RESPONSE_FORMAT=full`). */
    lastMeta;
    /** Debug payload from the most recent JSON envelope response (in `development` mode). */
    lastDebug;
    storage;
    files;
    realtime;
    auth;
    admins;
    collections;
    tables;
    cron;
    functions;
    recordServices = new Map();
    constructor(baseUrl = 'http://127.0.0.1:8085', config = {}) {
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
    table(name) {
        const cleanName = (name || '').trim();
        if (!this.recordServices.has(cleanName)) {
            this.recordServices.set(cleanName, new RecordService(this, cleanName));
        }
        return this.recordServices.get(cleanName);
    }
    /**
     * Alias for table(name)
     */
    from(name) {
        return this.table(name);
    }
    /**
     * Builds absolute URL with optional query parameters
     */
    buildUrl(path = '', query) {
        return buildUrl(this.baseUrl, path, query);
    }
    /**
     * Checks backend health
     */
    async health() {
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
    async transaction(operations, options = {}) {
        return this.send('/api/transactions', {
            method: 'POST',
            body: { operations },
            ...options,
        });
    }
    /**
     * Alias for transaction()
     */
    async batch(operations, options = {}) {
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
    async sql(query, params = [], options = {}) {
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
    async custom(endpointPath, options = {}) {
        const trimmed = (endpointPath || '').trim();
        if (trimmed.startsWith('/api/') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
            return this.send(trimmed, options);
        }
        return this.functions.invoke(trimmed, options);
    }
    /**
     * Alias for custom()
     */
    async endpoint(endpointPath, options = {}) {
        return this.custom(endpointPath, options);
    }
    /**
     * Calls a server-side JS function (`/api/fn/{*path}`).
     */
    async fn(functionPath, options = {}) {
        return this.functions.invoke(functionPath, options);
    }
    // ==========================================
    // Direct HTTP Methods
    // ==========================================
    /**
     * Sends a GET request
     */
    async get(path, options = {}) {
        return this.send(path, { ...options, method: 'GET' });
    }
    /**
     * Sends a POST request
     */
    async post(path, body, options = {}) {
        return this.send(path, { ...options, method: 'POST', body });
    }
    /**
     * Sends a PUT request
     */
    async put(path, body, options = {}) {
        return this.send(path, { ...options, method: 'PUT', body });
    }
    /**
     * Sends a PATCH request
     */
    async patch(path, body, options = {}) {
        return this.send(path, { ...options, method: 'PATCH', body });
    }
    /**
     * Sends a DELETE request
     */
    async delete(path, options = {}) {
        return this.send(path, { ...options, method: 'DELETE' });
    }
    /**
     * Centralized HTTP request dispatcher
     */
    async send(path, options = {}) {
        const method = (options.method || 'GET').toUpperCase();
        const query = options.query || options.params;
        let url = this.buildUrl(path, query);
        let finalMethod = method;
        const headers = {
            Accept: 'application/json, text/plain, */*',
            ...(options.headers || {}),
        };
        // Attach authorization bearer header if token is available
        if (this.authStore && this.authStore.token && !headers['Authorization'] && !headers['authorization']) {
            headers['Authorization'] = `Bearer ${this.authStore.token}`;
        }
        let requestOptions = options;
        if (this.beforeRequest) {
            const hookResult = await this.beforeRequest({
                path,
                url,
                method: finalMethod,
                headers,
                options: requestOptions,
            });
            if (hookResult && typeof hookResult === 'object') {
                if (hookResult.url)
                    url = hookResult.url;
                if (hookResult.method)
                    finalMethod = hookResult.method.toUpperCase();
                if (hookResult.headers)
                    Object.assign(headers, hookResult.headers);
                if (hookResult.options)
                    requestOptions = hookResult.options;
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
        let response;
        try {
            response = await fetchFunc(url, {
                method: finalMethod,
                headers,
                body,
                signal: requestOptions.signal,
            });
        }
        catch (err) {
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
                if (modified !== undefined)
                    return modified;
            }
            return null;
        }
        const contentType = response.headers.get('content-type') || '';
        let responseData;
        try {
            if (contentType.includes('application/json')) {
                responseData = await response.json();
            }
            else {
                responseData = await response.text();
            }
        }
        catch (parseErr) {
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
                message: (isObj && responseData.message) ||
                    `Failed request with status ${response.status}`,
            });
            if (this.onError) {
                await this.onError({ path, url, method: finalMethod, error: clientErr });
            }
            throw clientErr;
        }
        const shouldUnwrap = requestOptions.unwrap ?? this.unwrap;
        let finalData = responseData;
        if (shouldUnwrap &&
            isObj &&
            'item' in responseData &&
            (responseData.success === true || responseData.status === 'success')) {
            if (Array.isArray(responseData.item) &&
                envelopeMeta &&
                typeof envelopeMeta === 'object' &&
                envelopeMeta.current_page !== undefined) {
                finalData = {
                    page: envelopeMeta.current_page,
                    perPage: envelopeMeta.per_page,
                    totalItems: envelopeMeta.total,
                    totalPages: envelopeMeta.last_page,
                    items: responseData.item,
                };
            }
            else {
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
                return modified;
            }
        }
        return finalData;
    }
}
//# sourceMappingURL=PadiBase.js.map