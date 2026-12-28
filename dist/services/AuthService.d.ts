import { BaseService } from './BaseService.js';
import type { SendOptions, RecordAuthResponse, RecordModel, AuthMethodsResponse, OtpRequestResponse, TotpStatusResponse, TotpSetupResponse, AuthWithOAuth2Params, AuthWithTotpParams } from '../types.js';
/**
 * AuthService provides convenient shortcuts to PadiBase default auth endpoints (/api/auth/*)
 * which operate on the default 'users' collection.
 */
export declare class AuthService extends BaseService {
    /**
     * Log in with email/username and password.
     * On success, the token and user record are automatically stored in padi.authStore.
     */
    login<T = RecordModel>(identity: string, password: string, options?: SendOptions & {
        remember?: boolean;
        mfaId?: string;
        deviceType?: string;
    }): Promise<RecordAuthResponse<T>>;
    /**
     * Register a new user account.
     */
    register<T = RecordModel>(data: Record<string, any>, options?: SendOptions): Promise<RecordAuthResponse<T> | T>;
    /**
     * Get the current authenticated user's profile.
     */
    getProfile<T = RecordModel>(options?: SendOptions): Promise<T>;
    /**
     * Update the current authenticated user's profile.
     */
    updateProfile<T = RecordModel>(data: Record<string, any>, options?: SendOptions): Promise<T>;
    /**
     * Refresh the active session token and user profile.
     */
    refresh<T = RecordModel>(options?: SendOptions): Promise<RecordAuthResponse<T>>;
    /**
     * Change password for the current authenticated user.
     */
    changePassword(oldPassword: string, newPassword: string, passwordConfirm?: string, options?: SendOptions): Promise<any>;
    /**
     * Request password reset email.
     */
    requestPasswordReset(email: string, options?: SendOptions): Promise<any>;
    /**
     * Confirm password reset with token.
     */
    confirmPasswordReset(token: string, password: string, passwordConfirm?: string, options?: SendOptions): Promise<any>;
    /**
     * Request verification email.
     */
    requestVerification(email: string, options?: SendOptions): Promise<any>;
    /**
     * Confirm email verification with token.
     */
    confirmVerification(token: string, options?: SendOptions): Promise<any>;
    /**
     * Discover enabled auth methods and public OAuth2 providers (never exposes clientSecret).
     */
    listAuthMethods(options?: SendOptions): Promise<AuthMethodsResponse>;
    /**
     * Request a one-time login code (OTP) via email.
     */
    requestOtp(email: string, options?: SendOptions): Promise<OtpRequestResponse>;
    /**
     * Authenticate using an email OTP code (standalone or as MFA step 2).
     */
    authWithOtp<T = RecordModel>(otpId: string, code: string, options?: SendOptions & {
        remember?: boolean;
        mfaId?: string;
        deviceType?: string;
    }): Promise<RecordAuthResponse<T>>;
    /**
     * Authenticate using an OAuth2 authorization code (supports PKCE & MFA step 2).
     */
    authWithOAuth2<T = RecordModel>(params: AuthWithOAuth2Params, options?: SendOptions): Promise<RecordAuthResponse<T>>;
    /**
     * Check Google Authenticator / TOTP enrollment status for the current user.
     */
    totpStatus(options?: SendOptions): Promise<TotpStatusResponse>;
    /**
     * Start Google Authenticator / TOTP enrollment and obtain Base32 secret + otpauthUrl for QR code.
     */
    totpSetup(options?: SendOptions): Promise<TotpSetupResponse>;
    /**
     * Confirm Google Authenticator / TOTP setup with the first 6-digit code.
     */
    totpConfirm(code: string, options?: SendOptions): Promise<{
        enabled: boolean;
        message?: string;
    }>;
    /**
     * Disable Google Authenticator / TOTP using a valid TOTP code or account password.
     */
    totpDisable(params: {
        code?: string;
        password?: string;
    }, options?: SendOptions): Promise<{
        enabled: boolean;
        message?: string;
    }>;
    /**
     * Authenticate with a 6-digit Google Authenticator / TOTP code (standalone or MFA step 2).
     */
    authWithTotp<T = RecordModel>(params: AuthWithTotpParams, options?: SendOptions): Promise<RecordAuthResponse<T>>;
    /**
     * Log out the current user and clear local auth store.
     */
    logout(options?: SendOptions): Promise<void>;
}
//# sourceMappingURL=AuthService.d.ts.map