import { BaseService } from './BaseService.js';
/**
 * AuthService provides convenient shortcuts to PadiBase default auth endpoints (/api/auth/*)
 * which operate on the default 'users' collection.
 */
export class AuthService extends BaseService {
    /**
     * Log in with email/username and password.
     * On success, the token and user record are automatically stored in padi.authStore.
     */
    async login(identity, password, options = {}) {
        const { remember, mfaId, deviceType, ...sendOptions } = options;
        const res = await this.client.send('/api/auth/login', {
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
        const authPayload = res?.token ? res : res?.item;
        if (authPayload && authPayload.token) {
            this.client.authStore.save(authPayload.token, authPayload.record);
        }
        return res;
    }
    /**
     * Register a new user account.
     */
    async register(data, options = {}) {
        const res = await this.client.send('/api/auth/register', {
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
    async getProfile(options = {}) {
        const res = await this.client.send('/api/auth/me', {
            method: 'GET',
            ...options,
        });
        return res.record || res;
    }
    /**
     * Update the current authenticated user's profile.
     */
    async updateProfile(data, options = {}) {
        const res = await this.client.send('/api/auth/me', {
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
    async refresh(options = {}) {
        const res = await this.client.send('/api/auth/refresh', {
            method: 'POST',
            ...options,
        });
        const authPayload = res?.token ? res : res?.item;
        if (authPayload && authPayload.token) {
            this.client.authStore.save(authPayload.token, authPayload.record);
        }
        return res;
    }
    /**
     * Change password for the current authenticated user.
     */
    async changePassword(oldPassword, newPassword, passwordConfirm, options = {}) {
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
    async requestPasswordReset(email, options = {}) {
        return this.client.send('/api/auth/forgot-password', {
            method: 'POST',
            body: { email, identity: email },
            ...options,
        });
    }
    /**
     * Confirm password reset with token.
     */
    async confirmPasswordReset(token, password, passwordConfirm, options = {}) {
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
    async requestVerification(email, options = {}) {
        return this.client.send('/api/auth/request-verification', {
            method: 'POST',
            body: { email, identity: email },
            ...options,
        });
    }
    /**
     * Confirm email verification with token.
     */
    async confirmVerification(token, options = {}) {
        return this.client.send('/api/auth/confirm-verification', {
            method: 'POST',
            body: { token },
            ...options,
        });
    }
    /**
     * Discover enabled auth methods and public OAuth2 providers (never exposes clientSecret).
     */
    async listAuthMethods(options = {}) {
        return this.client.send('/api/auth/methods', {
            method: 'GET',
            ...options,
        });
    }
    /**
     * Request a one-time login code (OTP) via email.
     */
    async requestOtp(email, options = {}) {
        return this.client.send('/api/auth/request-otp', {
            method: 'POST',
            body: { email, identity: email },
            ...options,
        });
    }
    /**
     * Authenticate using an email OTP code (standalone or as MFA step 2).
     */
    async authWithOtp(otpId, code, options = {}) {
        const { remember, mfaId, deviceType, ...sendOptions } = options;
        const res = await this.client.send('/api/auth/auth-with-otp', {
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
        const authPayload = res?.token ? res : res?.item;
        if (authPayload && authPayload.token) {
            this.client.authStore.save(authPayload.token, authPayload.record);
        }
        return res;
    }
    /**
     * Authenticate using an OAuth2 authorization code (supports PKCE & MFA step 2).
     */
    async authWithOAuth2(params, options = {}) {
        const res = await this.client.send('/api/auth/auth-with-oauth2', {
            method: 'POST',
            body: params,
            ...options,
        });
        const authPayload = res?.token ? res : res?.item;
        if (authPayload && authPayload.token) {
            this.client.authStore.save(authPayload.token, authPayload.record);
        }
        return res;
    }
    /**
     * Check Google Authenticator / TOTP enrollment status for the current user.
     */
    async totpStatus(options = {}) {
        return this.client.send('/api/auth/totp/status', {
            method: 'GET',
            ...options,
        });
    }
    /**
     * Start Google Authenticator / TOTP enrollment and obtain Base32 secret + otpauthUrl for QR code.
     */
    async totpSetup(options = {}) {
        return this.client.send('/api/auth/totp/setup', {
            method: 'POST',
            ...options,
        });
    }
    /**
     * Confirm Google Authenticator / TOTP setup with the first 6-digit code.
     */
    async totpConfirm(code, options = {}) {
        return this.client.send('/api/auth/totp/confirm', {
            method: 'POST',
            body: { code },
            ...options,
        });
    }
    /**
     * Disable Google Authenticator / TOTP using a valid TOTP code or account password.
     */
    async totpDisable(params, options = {}) {
        return this.client.send('/api/auth/totp/disable', {
            method: 'POST',
            body: params,
            ...options,
        });
    }
    /**
     * Authenticate with a 6-digit Google Authenticator / TOTP code (standalone or MFA step 2).
     */
    async authWithTotp(params, options = {}) {
        const res = await this.client.send('/api/auth/auth-with-totp', {
            method: 'POST',
            body: params,
            ...options,
        });
        const authPayload = res?.token ? res : res?.item;
        if (authPayload && authPayload.token) {
            this.client.authStore.save(authPayload.token, authPayload.record);
        }
        return res;
    }
    /**
     * Log out the current user and clear local auth store.
     */
    async logout(options = {}) {
        try {
            await this.client.send('/api/auth/logout', {
                method: 'POST',
                ...options,
            });
        }
        catch {
            // Best effort
        }
        finally {
            this.client.authStore.clear();
        }
    }
}
//# sourceMappingURL=AuthService.js.map