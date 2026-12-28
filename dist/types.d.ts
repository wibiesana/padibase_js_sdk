/**
 * PadiBase TypeScript Types & Interfaces
 */
export interface RecordModel {
    id: string;
    created?: string;
    updated?: string;
    [key: string]: any;
}
export interface ListResult<T = RecordModel> {
    page: number;
    perPage: number;
    totalItems: number;
    totalPages: number;
    items: T[];
}
export interface SendOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | string;
    params?: Record<string, any>;
    query?: Record<string, any>;
    headers?: Record<string, string>;
    body?: any;
    signal?: AbortSignal;
    fetch?: typeof fetch;
    /** Override global `unwrap` setting for this request (`true` unwraps `RESPONSE_FORMAT=full` envelope). */
    unwrap?: boolean;
}
export interface PadiRequestContext {
    path: string;
    url: string;
    method: string;
    headers: Record<string, string>;
    options: SendOptions;
}
export interface PadiResponseContext {
    path: string;
    url: string;
    method: string;
    status: number;
    headers: Headers;
    raw: any;
    data: any;
    meta?: any;
    debug?: any;
}
export interface PadiErrorContext {
    path: string;
    url: string;
    method: string;
    error: any;
}
export type BeforeRequestHook = (ctx: PadiRequestContext) => void | Partial<PadiRequestContext> | Promise<void | Partial<PadiRequestContext>>;
export type AfterResponseHook = (ctx: PadiResponseContext) => any | Promise<any>;
export type OnErrorHook = (ctx: PadiErrorContext) => void | Promise<void>;
export interface CommonQueryParams {
    filter?: string;
    sort?: string;
    search?: string;
    q?: string;
    fields?: string;
    select?: string;
    with?: string | string[];
    expand?: string | string[];
    auto_load?: boolean;
    [key: string]: any;
}
export interface RecordListOptions extends SendOptions, CommonQueryParams {
    page?: number;
    perPage?: number;
}
export interface RecordFullListOptions extends SendOptions, CommonQueryParams {
    limit?: number;
    offset?: number;
}
export interface RecordOptions extends SendOptions, CommonQueryParams {
}
export interface OAuth2ProviderPublicInfo {
    name: string;
    displayName: string;
    clientId: string;
    authUrl: string;
    scopes: string;
    pkce: boolean;
}
export interface AuthMethodsResponse {
    allowRegister?: boolean;
    requireEmailVerification?: boolean;
    sessionMode?: 'multi' | 'single' | 'single_per_device';
    password: {
        enabled: boolean;
        identityFields: string[];
    };
    otp: {
        enabled: boolean;
        duration: number;
        length: number;
    };
    totp: {
        enabled: boolean;
        issuer: string;
    };
    oauth2: {
        enabled: boolean;
        providers: OAuth2ProviderPublicInfo[];
    };
    mfa: {
        enabled: boolean;
        duration: number;
        skipForOAuth2?: boolean;
    };
}
export interface OtpRequestResponse {
    otpId: string;
    expiresIn: number;
    message?: string;
    otpCode?: string;
}
export interface TotpStatusResponse {
    available: boolean;
    enabled: boolean;
}
export interface TotpSetupResponse {
    secret: string;
    otpauthUrl: string;
    issuer: string;
    account: string;
}
export interface OAuth2AuthMeta {
    id: string;
    provider: string;
    email: string;
    name: string;
    avatarUrl: string;
    isNew: boolean;
    rawUser?: Record<string, any>;
}
export interface AuthWithOAuth2Params {
    provider: string;
    code: string;
    redirectUrl: string;
    codeVerifier?: string;
    createData?: Record<string, any>;
    remember?: boolean;
    mfaId?: string;
    deviceType?: string;
}
export interface AuthWithTotpParams {
    code: string;
    identity?: string;
    email?: string;
    mfaId?: string;
    remember?: boolean;
    deviceType?: string;
}
export interface RecordAuthResponse<T = RecordModel> {
    token: string;
    record: T;
    meta?: OAuth2AuthMeta;
}
export interface RealtimeMessage<T = RecordModel> {
    action: 'create' | 'update' | 'delete' | string;
    table: string;
    record: T;
}
export type RealtimeCallback<T = RecordModel> = (message: RealtimeMessage<T>) => void;
export interface CountResult {
    collection: string;
    count: number;
    total: number;
}
export interface BatchDeleteResult {
    deleted: number;
    ids: string[];
    message?: string;
}
export interface TransactionOperation {
    action: 'create' | 'update' | 'delete' | 'insert' | 'sql' | string;
    table?: string;
    id?: string;
    data?: Record<string, any>;
    sql?: string;
    params?: any[] | Record<string, any>;
}
export interface TransactionResult {
    committed: boolean;
    total_operations: number;
    results: any[];
}
export interface AdminModel {
    id: string;
    email: string;
    created: string;
    updated: string;
}
export interface AdminAuthResponse {
    token: string;
    admin: AdminModel;
}
export interface SchemaField {
    name: string;
    type: string;
    required?: boolean;
    options?: Record<string, any>;
}
export interface CollectionModel {
    id?: string;
    name: string;
    type?: 'base' | 'auth' | 'view' | string;
    schema?: SchemaField[];
    listRule?: string | null;
    viewRule?: string | null;
    createRule?: string | null;
    updateRule?: string | null;
    deleteRule?: string | null;
    allRule?: string | null;
    realtime?: boolean;
    auto_load_relations?: boolean;
    [key: string]: any;
}
export type CronJobType = 'sql' | 'http';
export interface CronJobModel {
    id: string;
    name: string;
    schedule: string;
    job_type: CronJobType | string;
    enabled: boolean;
    sql_query?: string | null;
    http_method?: string | null;
    http_url?: string | null;
    http_headers?: Record<string, string> | null;
    http_body?: string | null;
    last_run_at?: string | null;
    last_status?: string | null;
    last_duration_ms?: number | null;
    last_error?: string | null;
    last_result?: string | null;
    next_run_at?: string | null;
    created_at: string;
    updated_at: string;
}
export interface CronJobCreateParams {
    name: string;
    schedule: string;
    job_type?: CronJobType;
    enabled?: boolean;
    sql_query?: string | null;
    http_method?: string | null;
    http_url?: string | null;
    http_headers?: Record<string, string> | null;
    http_body?: string | null;
}
export type CronJobUpdateParams = Partial<CronJobCreateParams>;
export interface CronExecutionResult {
    job_id: string;
    status: string;
    duration_ms: number;
    result?: string | null;
    error?: string | null;
}
export interface FunctionMeta {
    name: string;
    path: string;
    endpoint: string;
    methods: string[];
    rule: string;
    timeout_ms: number;
    size_bytes: number;
    updated_at: string;
}
export interface FunctionSource extends FunctionMeta {
    code: string;
}
//# sourceMappingURL=types.d.ts.map