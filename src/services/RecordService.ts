import { BaseService } from './BaseService.js';
import type {
  RecordModel,
  ListResult,
  RecordListOptions,
  RecordFullListOptions,
  RecordOptions,
  SendOptions,
  RecordAuthResponse,
  RealtimeCallback,
  CommonQueryParams,
  CountResult,
  BatchDeleteResult,
  AuthMethodsResponse,
  OtpRequestResponse,
  TotpStatusResponse,
  TotpSetupResponse,
  AuthWithOAuth2Params,
  AuthWithTotpParams,
} from '../types.js';

const SEND_OPTION_KEYS = new Set([
  'method',
  'headers',
  'body',
  'signal',
  'fetch',
  'query',
  'params',
]);

function splitSendAndQueryOptions(options: Record<string, any> = {}): {
  sendOptions: SendOptions;
  queryParams: Record<string, any>;
} {
  const sendOptions: SendOptions = {};
  const queryParams: Record<string, any> = {
    ...(options.query || {}),
    ...(options.params || {}),
  };

  for (const [k, v] of Object.entries(options)) {
    if (SEND_OPTION_KEYS.has(k)) {
      if (k !== 'query' && k !== 'params') {
        (sendOptions as any)[k] = v;
      }
    } else {
      queryParams[k] = v;
    }
  }

  return { sendOptions, queryParams };
}

export class RecordService<T = RecordModel> extends BaseService {
  readonly tableName: string;
  private actionWrappers: Map<string, Map<RealtimeCallback<T>, RealtimeCallback<T>>> = new Map();

  constructor(client: any, tableName: string) {
    super(client);
    this.tableName = tableName;
  }

  /**
   * Returns a paginated records list.
   *
   * @param page Page number (1-based, default 1)
   * @param perPage Number of records per page (default 30)
   * @param options Query filters or sorting (relations & projections are handled by backend settings)
   */
  async getList(
    page: number = 1,
    perPage: number = 30,
    options: RecordListOptions = {}
  ): Promise<ListResult<T>> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    return this.client.send<ListResult<T>>(`/api/${encodeURIComponent(this.tableName)}`, {
      ...sendOptions,
      method: 'GET',
      query: { ...queryParams, page, perPage },
    });
  }

  /**
   * Returns all records without pagination (PadiBase high-performance List All).
   * Backend automatically eager-loads configured relations and applies resource projections.
   */
  async getFullList(options: RecordFullListOptions = {}): Promise<T[]> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    return this.client.send<T[]>(`/api/${encodeURIComponent(this.tableName)}/all`, {
      ...sendOptions,
      method: 'GET',
      query: queryParams,
    });
  }

  /**
   * Alias for getFullList
   */
  async getAll(options: RecordFullListOptions = {}): Promise<T[]> {
    return this.getFullList(options);
  }

  /**
   * Returns the first record matching the query criteria.
   */
  async getFirst(options: RecordOptions = {}): Promise<T> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    return this.client.send<T>(`/api/${encodeURIComponent(this.tableName)}/first`, {
      ...sendOptions,
      method: 'GET',
      query: queryParams,
    });
  }

  /**
   * Helper that retrieves the first record matching a filter string.
   *
   * @example
   * ```ts
   * const user = await padi.table('users').getFirstListItem('email = "alex@test.com"');
   * ```
   */
  async getFirstListItem(filter: string, options: RecordOptions = {}): Promise<T> {
    return this.getFirst({ ...options, filter });
  }

  /**
   * Returns the total count of records matching the optional filter.
   *
   * @example
   * ```ts
   * const count = await padi.table('orders').getCount({ filter: 'status = "completed"' });
   * ```
   */
  async getCount(options: CommonQueryParams = {}): Promise<number> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    const res = await this.client.send<CountResult>(`/api/${encodeURIComponent(this.tableName)}/count`, {
      ...sendOptions,
      method: 'GET',
      query: queryParams,
    });
    return (res && typeof res.count === 'number') ? res.count : (res?.total || 0);
  }

  /**
   * Returns a single record by its ID.
   */
  async getOne(id: string, options: RecordOptions = {}): Promise<T> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    return this.client.send<T>(`/api/${encodeURIComponent(this.tableName)}/${encodeURIComponent(id)}`, {
      ...sendOptions,
      method: 'GET',
      query: queryParams,
    });
  }

  /**
   * Creates a new record. Supports plain object or FormData (for direct file uploads).
   */
  async create(body: FormData | Record<string, any>, options: RecordOptions = {}): Promise<T> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    return this.client.send<T>(`/api/${encodeURIComponent(this.tableName)}`, {
      ...sendOptions,
      method: 'POST',
      body,
      query: queryParams,
    });
  }

  /**
   * Creates multiple records in a single batch operation.
   *
   * @example
   * ```ts
   * const created = await padi.table('tags').createBatch([
   *   { name: 'Rust' },
   *   { name: 'TypeScript' }
   * ]);
   * ```
   */
  async createBatch(items: Array<Record<string, any>>, options: RecordOptions = {}): Promise<T[]> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    return this.client.send<T[]>(`/api/${encodeURIComponent(this.tableName)}/batch-create`, {
      ...sendOptions,
      method: 'POST',
      body: { items },
      query: queryParams,
    });
  }

  /**
   * Updates an existing record by ID.
   */
  async update(id: string, body: FormData | Record<string, any>, options: RecordOptions = {}): Promise<T> {
    const { sendOptions, queryParams } = splitSendAndQueryOptions(options);
    return this.client.send<T>(`/api/${encodeURIComponent(this.tableName)}/${encodeURIComponent(id)}`, {
      ...sendOptions,
      method: 'PATCH',
      body,
      query: queryParams,
    });
  }

  /**
   * Deletes a record by ID.
   */
  async delete(id: string, options: SendOptions = {}): Promise<boolean> {
    await this.client.send(`/api/${encodeURIComponent(this.tableName)}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      ...options,
    });
    return true;
  }

  /**
   * Deletes multiple records by their IDs in a single batch.
   *
   * @example
   * ```ts
   * const res = await padi.table('logs').deleteBatch(['id_1', 'id_2']);
   * console.log(`Deleted ${res.deleted} records`);
   * ```
   */
  async deleteBatch(ids: string[], options: SendOptions = {}): Promise<BatchDeleteResult> {
    return this.client.send<BatchDeleteResult>(`/api/${encodeURIComponent(this.tableName)}/batch-delete`, {
      method: 'POST',
      body: { ids },
      ...options,
    });
  }

  /**
   * Exports records from this collection as JSON.
   */
  async export(options: CommonQueryParams = {}): Promise<any> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/export`, {
      method: 'GET',
      query: options,
    });
  }

  /**
   * Imports an array of records into this collection.
   */
  async import(items: Array<Record<string, any>>, options: SendOptions = {}): Promise<any> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/import`, {
      method: 'POST',
      body: { items },
      ...options,
    });
  }

  // ==========================================
  // Auth Table Methods
  // ==========================================

  /**
   * Authenticates a user by email/username and password.
   * Token & record are automatically saved to client.authStore.
   */
  async authWithPassword(
    identity: string,
    password: string,
    options: SendOptions & { remember?: boolean; mfaId?: string; deviceType?: string } = {}
  ): Promise<RecordAuthResponse<T>> {
    const { remember, mfaId, deviceType, ...sendOptions } = options;
    const res = await this.client.send<RecordAuthResponse<T>>(
      `/api/${encodeURIComponent(this.tableName)}/login`,
      {
        method: 'POST',
        body: {
          identity,
          email: identity,
          username: identity,
          password,
          ...(remember === undefined ? {} : { remember }),
          ...(mfaId ? { mfaId } : {}),
          ...(deviceType ? { deviceType } : {}),
        },
        ...sendOptions,
      }
    );

    if (res && res.token) {
      this.client.authStore.save(res.token, res.record);
    }

    return res;
  }

  /**
   * Registers a new user account.
   */
  async register(
    data: Record<string, any>,
    options: SendOptions = {}
  ): Promise<RecordAuthResponse<T> | T> {
    const res = await this.client.send<any>(
      `/api/${encodeURIComponent(this.tableName)}/register`,
      {
        method: 'POST',
        body: data,
        ...options,
      }
    );

    if (res && res.token && res.record) {
      this.client.authStore.save(res.token, res.record);
    }

    return res;
  }

  /**
   * Retrieves the current logged in user profile.
   */
  async getProfile(options: SendOptions = {}): Promise<T> {
    const res = await this.client.send<any>(
      `/api/${encodeURIComponent(this.tableName)}/me`,
      {
        method: 'GET',
        ...options,
      }
    );
    return res.record || res;
  }

  /**
   * Updates the current logged in user profile.
   */
  async updateProfile(data: Record<string, any>, options: SendOptions = {}): Promise<T> {
    const res = await this.client.send<any>(
      `/api/${encodeURIComponent(this.tableName)}/me`,
      {
        method: 'PATCH',
        body: data,
        ...options,
      }
    );
    const updated = res.record || res;
    if (this.client.authStore.isValid && updated) {
      this.client.authStore.save(this.client.authStore.token, updated);
    }
    return updated;
  }

  /**
   * Refreshes the authentication token and user record.
   */
  async authRefresh(options: SendOptions = {}): Promise<RecordAuthResponse<T>> {
    const res = await this.client.send<RecordAuthResponse<T>>(
      `/api/${encodeURIComponent(this.tableName)}/auth-refresh`,
      {
        method: 'POST',
        ...options,
      }
    );

    if (res && res.token) {
      this.client.authStore.save(res.token, res.record);
    }

    return res;
  }

  /**
   * Sends a password reset request email for an account in this collection.
   */
  async requestPasswordReset(email: string, options: SendOptions = {}): Promise<any> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/request-password-reset`, {
      method: 'POST',
      body: { email, identity: email },
      ...options,
    });
  }

  /**
   * Confirms password reset using token and sets a new password.
   */
  async confirmPasswordReset(
    token: string,
    password: string,
    passwordConfirm?: string,
    options: SendOptions = {}
  ): Promise<any> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/confirm-password-reset`, {
      method: 'POST',
      body: {
        token,
        password,
        newPassword: password,
        passwordConfirm: passwordConfirm || password,
      },
      ...options,
    });
  }

  /**
   * Requests an email verification message for an account in this collection.
   */
  async requestVerification(email: string, options: SendOptions = {}): Promise<any> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/request-verification`, {
      method: 'POST',
      body: { email, identity: email },
      ...options,
    });
  }

  /**
   * Confirms user email verification using token.
   */
  async confirmVerification(token: string, options: SendOptions = {}): Promise<any> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/confirm-verification`, {
      method: 'POST',
      body: { token },
      ...options,
    });
  }

  /**
   * Changes the password for the current authenticated user in this collection.
   */
  async changePassword(
    oldPassword: string,
    newPassword: string,
    passwordConfirm?: string,
    options: SendOptions = {}
  ): Promise<any> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/change-password`, {
      method: 'POST',
      body: {
        oldPassword,
        newPassword,
        passwordConfirm: passwordConfirm || newPassword,
      },
      ...options,
    });
  }

  /**
   * Discovers enabled auth methods and public OAuth2 providers for this auth table.
   */
  async listAuthMethods(options: SendOptions = {}): Promise<AuthMethodsResponse> {
    return this.client.send<AuthMethodsResponse>(
      `/api/${encodeURIComponent(this.tableName)}/auth-methods`,
      {
        method: 'GET',
        ...options,
      }
    );
  }

  /**
   * Requests a one-time login code (OTP) via email for this auth table.
   */
  async requestOtp(email: string, options: SendOptions = {}): Promise<OtpRequestResponse> {
    return this.client.send<OtpRequestResponse>(
      `/api/${encodeURIComponent(this.tableName)}/request-otp`,
      {
        method: 'POST',
        body: { email, identity: email },
        ...options,
      }
    );
  }

  /**
   * Authenticates using an email OTP code (standalone or as MFA step 2).
   */
  async authWithOtp(
    otpId: string,
    code: string,
    options: SendOptions & { remember?: boolean; mfaId?: string; deviceType?: string } = {}
  ): Promise<RecordAuthResponse<T>> {
    const { remember, mfaId, deviceType, ...sendOptions } = options;
    const res = await this.client.send<RecordAuthResponse<T>>(
      `/api/${encodeURIComponent(this.tableName)}/auth-with-otp`,
      {
        method: 'POST',
        body: {
          otpId,
          password: code,
          ...(remember === undefined ? {} : { remember }),
          ...(mfaId ? { mfaId } : {}),
          ...(deviceType ? { deviceType } : {}),
        },
        ...sendOptions,
      }
    );

    if (res && res.token) {
      this.client.authStore.save(res.token, res.record);
    }

    return res;
  }

  /**
   * Authenticates using an OAuth2 authorization code (supports PKCE & MFA step 2).
   */
  async authWithOAuth2(
    params: AuthWithOAuth2Params,
    options: SendOptions = {}
  ): Promise<RecordAuthResponse<T>> {
    const res = await this.client.send<RecordAuthResponse<T>>(
      `/api/${encodeURIComponent(this.tableName)}/auth-with-oauth2`,
      {
        method: 'POST',
        body: params,
        ...options,
      }
    );

    if (res && res.token) {
      this.client.authStore.save(res.token, res.record);
    }

    return res;
  }

  /**
   * Checks Google Authenticator / TOTP enrollment status for the current user.
   */
  async totpStatus(options: SendOptions = {}): Promise<TotpStatusResponse> {
    return this.client.send<TotpStatusResponse>(
      `/api/${encodeURIComponent(this.tableName)}/totp/status`,
      {
        method: 'GET',
        ...options,
      }
    );
  }

  /**
   * Starts Google Authenticator / TOTP enrollment and returns secret + otpauthUrl for QR code.
   */
  async totpSetup(options: SendOptions = {}): Promise<TotpSetupResponse> {
    return this.client.send<TotpSetupResponse>(
      `/api/${encodeURIComponent(this.tableName)}/totp/setup`,
      {
        method: 'POST',
        ...options,
      }
    );
  }

  /**
   * Confirms Google Authenticator / TOTP setup with the first 6-digit code.
   */
  async totpConfirm(
    code: string,
    options: SendOptions = {}
  ): Promise<{ enabled: boolean; message?: string }> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/totp/confirm`, {
      method: 'POST',
      body: { code },
      ...options,
    });
  }

  /**
   * Disables Google Authenticator / TOTP using a valid TOTP code or account password.
   */
  async totpDisable(
    params: { code?: string; password?: string },
    options: SendOptions = {}
  ): Promise<{ enabled: boolean; message?: string }> {
    return this.client.send(`/api/${encodeURIComponent(this.tableName)}/totp/disable`, {
      method: 'POST',
      body: params,
      ...options,
    });
  }

  /**
   * Authenticates with a 6-digit Google Authenticator / TOTP code (standalone or MFA step 2).
   */
  async authWithTotp(
    params: AuthWithTotpParams,
    options: SendOptions = {}
  ): Promise<RecordAuthResponse<T>> {
    const res = await this.client.send<RecordAuthResponse<T>>(
      `/api/${encodeURIComponent(this.tableName)}/auth-with-totp`,
      {
        method: 'POST',
        body: params,
        ...options,
      }
    );

    if (res && res.token) {
      this.client.authStore.save(res.token, res.record);
    }

    return res;
  }

  /**
   * Logs out the user and clears client authStore.
   */
  async logout(options: SendOptions = {}): Promise<void> {
    try {
      await this.client.send(
        `/api/${encodeURIComponent(this.tableName)}/logout`,
        {
          method: 'POST',
          ...options,
        }
      );
    } catch {
      // Best effort
    } finally {
      this.client.authStore.clear();
    }
  }

  // ==========================================
  // Realtime Subscriptions on Table
  // ==========================================

  /**
   * Subscribes to realtime events for this table.
   *
   * @param topicOrCallback
   * - `'*'` (default): all events (create, update, delete) for all records in this table
   * - `'create'` | `'update'` | `'delete'`: filter by action type for this table
   * - `'RECORD_ID'`: all events for a specific record ID
   * - `callback`: directly listen to all events
   * @param maybeCallback Handler receiving `{ action, table, record }`
   * @returns Unsubscribe function
   */
  subscribe(
    topicOrCallback: string | RealtimeCallback<T> = '*',
    maybeCallback?: RealtimeCallback<T>
  ): () => void {
    let topic: string = '*';
    let callback: RealtimeCallback<T>;

    if (typeof topicOrCallback === 'function') {
      topic = '*';
      callback = topicOrCallback;
    } else {
      topic = topicOrCallback || '*';
      callback = maybeCallback!;
    }

    const actionFilter = ['create', 'update', 'delete'].includes(topic.toLowerCase())
      ? topic.toLowerCase()
      : null;

    let actualCallback: RealtimeCallback<T> = callback;
    if (actionFilter) {
      let byAction = this.actionWrappers.get(actionFilter);
      if (!byAction) {
        byAction = new Map();
        this.actionWrappers.set(actionFilter, byAction);
      }
      let wrapper = byAction.get(callback);
      if (!wrapper) {
        wrapper = (e) => {
          if (e.action === actionFilter) callback(e);
        };
        byAction.set(callback, wrapper);
      }
      actualCallback = wrapper;
    }

    let subTopic = this.tableName;
    if (topic && topic !== '*' && !actionFilter) {
      subTopic = `${this.tableName}/${topic}`;
    }
    const unsub = this.client.realtime.subscribe(subTopic, actualCallback);
    return () => {
      unsub();
      if (actionFilter) {
        this.actionWrappers.get(actionFilter)?.delete(callback);
      }
    };
  }

  /**
   * Helper to subscribe only to 'create' events for this table.
   */
  onCreate(callback: RealtimeCallback<T>): () => void {
    return this.subscribe('create', callback);
  }

  /**
   * Helper to subscribe only to 'update' events for this table.
   */
  onUpdate(callback: RealtimeCallback<T>): () => void {
    return this.subscribe('update', callback);
  }

  /**
   * Helper to subscribe only to 'delete' events for this table.
   */
  onDelete(callback: RealtimeCallback<T>): () => void {
    return this.subscribe('delete', callback);
  }

  /**
   * Unsubscribes from realtime events for this table.
   *
   * - `unsubscribe()`: Removes ALL listeners for this table (both wildcard '*' and specific record IDs).
   * - `unsubscribe('*')`: Removes wildcard listeners for this table.
   * - `unsubscribe('RECORD_ID')`: Removes listeners for a specific record ID.
   * - `unsubscribe(topic, callback)`: Removes a specific callback function for that topic.
   */
  unsubscribe(topic?: string, callback?: RealtimeCallback<T>): void {
    if (!topic) {
      this.actionWrappers.clear();
      this.client.realtime.unsubscribeByPrefix(this.tableName);
      return;
    }

    if (topic === '*') {
      this.client.realtime.unsubscribe(this.tableName, callback);
      return;
    }

    const lowerTopic = topic.toLowerCase();
    if (['create', 'update', 'delete'].includes(lowerTopic)) {
      if (callback) {
        const wrapper = this.actionWrappers.get(lowerTopic)?.get(callback);
        this.actionWrappers.get(lowerTopic)?.delete(callback);
        if (wrapper) {
          this.client.realtime.unsubscribe(this.tableName, wrapper);
        }
      } else {
        const wrappers = this.actionWrappers.get(lowerTopic);
        if (wrappers) {
          for (const wrapper of wrappers.values()) {
            this.client.realtime.unsubscribe(this.tableName, wrapper);
          }
          wrappers.clear();
        }
      }
      return;
    }

    let subTopic = `${this.tableName}/${topic}`;
    this.client.realtime.unsubscribe(subTopic, callback);
  }
}
