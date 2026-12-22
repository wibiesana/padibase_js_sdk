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
        const { remember, ...sendOptions } = options;
        const res = await this.client.send('/api/auth/login', {
            method: 'POST',
            body: {
                identity,
                email: identity,
                username: identity,
                password,
                ...(remember === undefined ? {} : { remember }),
            },
            ...sendOptions,
        });
        if (res && res.token) {
            this.client.authStore.save(res.token, res.record);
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
        if (res && res.token && res.record) {
            this.client.authStore.save(res.token, res.record);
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
        if (res && res.token) {
            this.client.authStore.save(res.token, res.record);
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