import { fail, redirect } from '@sveltejs/kit';
import { t } from '$lib/i18n.js';
import { recordAudit } from '$lib/server/audit.js';
import { requireAuthenticated } from '$lib/server/auth.js';
import { hashPassword, validatePasswordStrength, verifyPassword } from '$lib/server/passwords.js';
import { getUserById, setPassword } from '$lib/server/repos/users.js';
import { createSession, deleteUserSessions, setSessionCookie } from '$lib/server/sessions.js';
import { asString } from '$lib/server/validation.js';
import { timingSafeEqual } from '$lib/server/csrf.js';

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
	const user = requireAuthenticated(locals);
	return {
		csrf: locals.csrf,
		forced: user.mustChangePassword,
		lodge: locals.lodge,
		locale: locals.locale
	};
}

/** @type {import('./$types').Actions} */
export const actions = {
	default: async ({ request, locals, cookies }) => {
		const user = requireAuthenticated(locals);
		const form = await request.formData();
		const csrf = asString(form.get('csrf'));
		if (!timingSafeEqual(csrf, locals.csrf)) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}

		const current = asString(form.get('currentPassword'));
		const next = asString(form.get('newPassword'));
		const confirm = asString(form.get('newPasswordConfirm'));

		const row = getUserById(locals.db, user.id);
		if (!row) {
			return fail(400, {
				errorKey: 'auth.accountNotFound',
				error: t(locals.locale, 'auth.accountNotFound')
			});
		}

		const currentOk = await verifyPassword(row.password_hash, current);
		if (!currentOk) {
			return fail(400, {
				errorKey: 'auth.currentPasswordWrong',
				error: t(locals.locale, 'auth.currentPasswordWrong')
			});
		}

		const pwError = validatePasswordStrength(next);
		if (pwError) {
			return fail(400, {
				errorKey: 'auth.passwordMinLength',
				error: t(locals.locale, 'auth.passwordMinLength')
			});
		}
		if (next !== confirm) {
			return fail(400, {
				errorKey: 'auth.passwordMismatch',
				error: t(locals.locale, 'auth.passwordMismatch')
			});
		}
		if (current === next) {
			return fail(400, {
				errorKey: 'auth.passwordSameAsCurrent',
				error: t(locals.locale, 'auth.passwordSameAsCurrent')
			});
		}

		const hash = await hashPassword(next);
		setPassword(locals.db, user.id, hash);
		// Evict every other session and re-issue a fresh one for this browser.
		deleteUserSessions(locals.db, user.id);
		const session = createSession(locals.db, user.id);
		setSessionCookie(cookies, session.id, session.expiresAt);
		recordAudit(locals.db, {
			actorUserId: user.id,
			actorEmail: locals.person?.email,
			action: 'password_changed',
			entityType: 'user',
			entityId: user.id,
			summary: 'Password updated'
		});

		redirect(303, '/');
	}
};
