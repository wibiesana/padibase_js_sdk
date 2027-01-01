# Changelog

All notable changes to the **PadiBase JavaScript/TypeScript SDK** (`padibase`) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.1.7] - 2026-12-31

### Added

- **Nested Storage Subfolder Support (`src/services/FileService.ts`, `tests/sdk.test.js`)**:
  - Exported `StorageUploadOptions` and `StorageListOptions` with optional `folder?: string` for `padi.storage.upload(bucket, file, { folder })` and `padi.storage.list(bucket, search, { folder })`.
  - Added optional `folder?: string` to `StorageUploadResult`.
  - Updated `FileService.getUrl()` and `FileService.delete()` to encode nested path segments per `/` (`encodePathSegments`) instead of encoding `/` as `%2F`.
- **Session Policy & Device Channel Support (`src/services/AuthService.ts`, `src/services/RecordService.ts`, `src/types.ts`)**:
  - Added optional `deviceType?: string` (e.g. `'web'`, `'mobile'`, `'desktop'`, `'tablet'`, or custom channel) to `padi.auth.login()`, `padi.auth.authWithOtp()`, `padi.table(name).authWithPassword()`, `padi.table(name).authWithOtp()`, `AuthWithOAuth2Params`, and `AuthWithTotpParams` for per-device session policies (`single_per_device`).
  - Added optional `sessionMode?: 'multi' | 'single' | 'single_per_device'` to `AuthMethodsResponse`.

---

## [0.1.5] - 2026-12-27

### Added

- **Global Request/Response Interceptors (`src/PadiBase.ts`, `src/types.ts`)**:
  - Added `beforeRequest`, `afterResponse`, and `onError` hooks (sync or async) to `PadiBaseConfig` and `PadiBase` for dynamic header injection (e.g. `X-Terminal-Id`, `X-Port-Id`), dev logging, response transformation, and centralized error handling.
  - Exported `PadiRequestContext`, `PadiResponseContext`, `PadiErrorContext`, `BeforeRequestHook`, `AfterResponseHook`, and `OnErrorHook` types.
- **Envelope Unwrap Control & Metadata Properties (`src/PadiBase.ts`, `src/types.ts`)**:
  - Added `unwrap` option on `PadiBaseConfig` (default `true`) and per-request override via `SendOptions.unwrap` (`false` returns raw `{ success, item, meta, debug }` envelopes).
  - Added `padi.lastMeta` and `padi.lastDebug` properties to inspect pagination metadata and dev-mode debug payloads from the latest `RESPONSE_FORMAT=full` response.
- **Auth Method Types (`src/types.ts`)**:
  - Added optional `skipForOAuth2?: boolean` to `AuthMethodsResponse.mfa`.
  - Added optional `requireEmailVerification?: boolean` to `AuthMethodsResponse`.

### Fixed

- **Auth Token Persistence with `unwrap: false` (`src/services/AuthService.ts`)**: Updated `login`, `register`, `refresh`, `authWithOtp`, `authWithOAuth2`, and `authWithTotp` to read `res.item` when saving tokens/records to `authStore` if envelope unwrapping is disabled.

---

## [0.1.4] - 2026-12-24

### Added

- **Multi-Method Auth Support (`src/services/AuthService.ts`, `src/services/RecordService.ts`, `src/types.ts`)**:
  - `listAuthMethods()` — discover enabled auth methods (`password`, `otp`, `totp`, `oauth2`, `mfa`) and public OAuth2 provider metadata.
  - `requestOtp()` & `authWithOtp()` — Email OTP request and verification flow.
  - `authWithOAuth2()` — OAuth2 authorization code exchange (with optional PKCE `codeVerifier`).
  - `totpStatus()`, `totpSetup()`, `totpConfirm()`, `totpDisable()`, & `authWithTotp()` — Google Authenticator / TOTP enrollment and verification.
  - Optional `mfaId` parameter on `login()` / `authWithPassword()` and auth methods for 2-step MFA completion.
  - Added `allowRegister?: boolean` to `AuthMethodsResponse`.
- **Automatic Response Envelope Unwrapping (`src/PadiBase.ts`)**:
  - `PadiBase.send()` now automatically unwraps PadiBase `item` (and paginated `item` + `meta`) envelopes so SDK methods work consistently across `full`, `simple`, and `raw` response formats.

### Fixed

- **Duplicate Field Error on `authWithOtp` (`src/services/AuthService.ts`, `src/services/RecordService.ts`)**: Removed the duplicate `code` property from the request body so only `password` is sent, avoiding Serde `422 duplicate field` errors.

---

## [0.1.3] - 2026-12-22

### Added

- Automated npm release workflow (`.github/workflows/release.yml`).
- Auth, record, admin, and `BaseAuthStore` improvements (`remember` session option, `AuthService` and `RecordService` updates, TypeScript definitions, and core SDK unit tests).

---

## [0.1.0] - Initial Release

### Added

- Core zero-dependency `PadiBase` client with `AuthStore`, `AuthService`, `RecordService`, `AdminService`, `CollectionService`, `StorageService`/`FileService`, `RealtimeService` (SSE), batch/transaction helpers, custom SQL, and dynamic custom endpoint invocation.
- Full TypeScript declarations (`dist/index.d.ts`) and Node.js built-in test runner suite (`npm test`).
