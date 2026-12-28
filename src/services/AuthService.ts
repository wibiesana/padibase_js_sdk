import { BaseService } from './BaseService.js';
import type {
  SendOptions,
  RecordAuthResponse,
  RecordModel,
  AuthMethodsResponse,
  OtpRequestResponse,
  TotpStatusResponse,
  TotpSetupResponse,
  AuthWithOAuth2Params,
  AuthWithTotpParams,
} from '../types.js';

/**
 * AuthService provides convenient shortcuts to PadiBase default auth endpoints (/api/auth/*)
 * which operate on the default 'users' collection.
 */
export class AuthService extends BaseService {
  /**
   * Log in with email/username and password.
   * On success, the token and user record are automatically stored in padi.authStore.
   */
  async login<T = RecordModel>(
    identity: string,
    password: string,
    options: SendOptions & { remember?: boolean; mfaId?: string; deviceType?: string } = {}
  ): Promise<RecordAuthResponse<T>> {
    const { remember, mfaId, deviceType, ...sendOptions } = options;
    const res = await this.client.send<RecordAuthResponse<T>>('/api/auth/login', {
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
    });

    const authPayload = (res as any)?.token ? res : (res as any)?.item;
    if (authPayload && authPayload.token) {
      this.client.authStore.save(authPayload.token, authPayload.record);
    }

    return res;
  }

  /**
   * Register a new user account.
   */
  async register<T = RecordModel>(
    data: Record<string, any>,
    options: SendOptions = {}
  ): Promise<RecordAuthResponse<T> | T> {
    const res = await this.client.send<any>('/api/auth/register', {
      method: 'POST',
      body: data,
      ...options,
    });

    const authPayload = res?.token ? res : res?.item;
    if (authPayload && authPayload.token && authPayload.record) {
      this.client.authStore.save(authPayload.token, authPayload.record);
    }

    return res;
  }

  /**
   * Get the current authenticated user's profile.
   */
  async getProfile<T = RecordModel>(options: SendOptions = {}): Promise<T> {
    const res = await this.client.send<any>('/api/auth/me', {
      method: 'GET',
      ...options,
    });
    return res.record || res;
  }

  /**
   * Update the current authenticated user's profile.
   */
  async updateProfile<T = RecordModel>(
    data: Record<string, any>,
    options: SendOptions = {}
  ): Promise<T> {
    const res = await this.client.send<any>('/api/auth/me', {
      method: 'PATCH',
      body: data,
      ...options,
    });
    const updated = res.record || res;
    if (this.client.authStore.isValid && updated) {
      this.client.authStore.save(this.client.authStore.token, updated);
    }
    return updated;
  }

  /**
   * Refresh the active session token and user profile.
   */
  async refresh<T = RecordModel>(options: SendOptions = {}): Promise<RecordAuthResponse<T>> {
    const res = await this.client.send<RecordAuthResponse<T>>('/api/auth/refresh', {
      method: 'POST',
      ...options,
    });

    const authPayload = (res as any)?.token ? res : (res as any)?.item;
    if (authPayload && authPayload.token) {
      this.client.authStore.save(authPayload.token, authPayload.record);
    }

    return res;
  }

  /**
   * Change password for the current authenticated user.
   */
  async changePassword(
    oldPassword: string,
    newPassword: string,
    passwordConfirm?: string,
    options: SendOptions = {}
  ): Promise<any> {
    return this.client.send('/api/auth/change-password', {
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
   * Request password reset email.
   */
  async requestPasswordReset(email: string, options: SendOptions = {}): Promise<any> {
    return this.client.send('/api/auth/forgot-password', {
      method: 'POST',
      body: { email, identity: email },
      ...options,
    });
  }

  /**
   * Confirm password reset with token.
   */
  async confirmPasswordReset(
    token: string,
    password: string,
    passwordConfirm?: string,
    options: SendOptions = {}
  ): Promise<any> {
    return this.client.send('/api/auth/reset-password', {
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
   * Request verification email.
   */
  async requestVerification(email: string, options: SendOptions = {}): Promise<any> {
    return this.client.send('/api/auth/request-verification', {
      method: 'POST',
      body: { email, identity: email },
      ...options,
    });
  }

  /**
   * Confirm email verification with token.
   */
  async confirmVerification(token: string, options: SendOptions = {}): Promise<any> {
    return this.client.send('/api/auth/confirm-verification', {
      method: 'POST',
      body: { token },
      ...options,
    });
  }

  /**
   * Discover enabled auth methods and public OAuth2 providers (never exposes clientSecret).
   */
  async listAuthMethods(options: SendOptions = {}): Promise<AuthMethodsResponse> {
    return this.client.send<AuthMethodsResponse>('/api/auth/methods', {
      method: 'GET',
      ...options,
    });
  }

  /**
   * Request a one-time login code (OTP) via email.
   */
  async requestOtp(email: string, options: SendOptions = {}): Promise<OtpRequestResponse> {
    return this.client.send<OtpRequestResponse>('/api/auth/request-otp', {
      method: 'POST',
      body: { email, identity: email },
      ...options,
    });
  }

  /**
   * Authenticate using an email OTP code (standalone or as MFA step 2).
   */
  async authWithOtp<T = RecordModel>(
    otpId: string,
    code: string,
    options: SendOptions & { remember?: boolean; mfaId?: string; deviceType?: string } = {}
  ): Promise<RecordAuthResponse<T>> {
    const { remember, mfaId, deviceType, ...sendOptions } = options;
    const res = await this.client.send<RecordAuthResponse<T>>('/api/auth/auth-with-otp', {
      method: 'POST',
      body: {
        otpId,
        password: code,
        ...(remember === undefined ? {} : { remember }),
        ...(mfaId ? { mfaId } : {}),
        ...(deviceType ? { deviceType } : {}),
      },
      ...sendOptions,
    });

    const authPayload = (res as any)?.token ? res : (res as any)?.item;
    if (authPayload && authPayload.token) {
      this.client.authStore.save(authPayload.token, authPayload.record);
    }

    return res;
  }

  /**
   * Authenticate using an OAuth2 authorization code (supports PKCE & MFA step 2).
   */
  async authWithOAuth2<T = RecordModel>(
    params: AuthWithOAuth2Params,
    options: SendOptions = {}
  ): Promise<RecordAuthResponse<T>> {
    const res = await this.client.send<RecordAuthResponse<T>>('/api/auth/auth-with-oauth2', {
      method: 'POST',
      body: params,
      ...options,
    });

    const authPayload = (res as any)?.token ? res : (res as any)?.item;
    if (authPayload && authPayload.token) {
      this.client.authStore.save(authPayload.token, authPayload.record);
    }

    return res;
  }

  /**
   * Check Google Authenticator / TOTP enrollment status for the current user.
   */
  async totpStatus(options: SendOptions = {}): Promise<TotpStatusResponse> {
    return this.client.send<TotpStatusResponse>('/api/auth/totp/status', {
      method: 'GET',
      ...options,
    });
  }

  /**
   * Start Google Authenticator / TOTP enrollment and obtain Base32 secret + otpauthUrl for QR code.
   */
  async totpSetup(options: SendOptions = {}): Promise<TotpSetupResponse> {
    return this.client.send<TotpSetupResponse>('/api/auth/totp/setup', {
      method: 'POST',
      ...options,
    });
  }

  /**
   * Confirm Google Authenticator / TOTP setup with the first 6-digit code.
   */
  async totpConfirm(
    code: string,
    options: SendOptions = {}
  ): Promise<{ enabled: boolean; message?: string }> {
    return this.client.send('/api/auth/totp/confirm', {
      method: 'POST',
      body: { code },
      ...options,
    });
  }

  /**
   * Disable Google Authenticator / TOTP using a valid TOTP code or account password.
   */
  async totpDisable(
    params: { code?: string; password?: string },
    options: SendOptions = {}
  ): Promise<{ enabled: boolean; message?: string }> {
    return this.client.send('/api/auth/totp/disable', {
      method: 'POST',
      body: params,
      ...options,
    });
  }

  /**
   * Authenticate with a 6-digit Google Authenticator / TOTP code (standalone or MFA step 2).
   */
  async authWithTotp<T = RecordModel>(
    params: AuthWithTotpParams,
    options: SendOptions = {}
  ): Promise<RecordAuthResponse<T>> {
    const res = await this.client.send<RecordAuthResponse<T>>('/api/auth/auth-with-totp', {
      method: 'POST',
      body: params,
      ...options,
    });

    const authPayload = (res as any)?.token ? res : (res as any)?.item;
    if (authPayload && authPayload.token) {
      this.client.authStore.save(authPayload.token, authPayload.record);
    }

    return res;
  }

  /**
   * Log out the current user and clear local auth store.
   */
  async logout(options: SendOptions = {}): Promise<void> {
    try {
      await this.client.send('/api/auth/logout', {
        method: 'POST',
        ...options,
      });
    } catch {
      // Best effort
    } finally {
      this.client.authStore.clear();
    }
  }
}

