import { fail, redirect } from '@sveltejs/kit';
import { GENDERS, PERSON_STATUS, ROLES } from '$lib/constants.js';
import { t } from '$lib/i18n.js';
import { recordAudit } from '$lib/server/audit.js';
import { transaction } from '$lib/server/db.js';
import { hashPassword, validatePasswordStrength } from '$lib/server/passwords.js';
import { insertPerson } from '$lib/server/repos/people.js';
import { getLodgeSettings, updateLodgeSettings } from '$lib/server/repos/settings.js';
import { insertUser, isSetupComplete, markSetupComplete } from '$lib/server/repos/users.js';
import { createSession, setSessionCookie } from '$lib/server/sessions.js';
import { asString, isValidEmail, normalizeEmail } from '$lib/server/validation.js';
import { isValidIsoDate } from '$lib/dates.js';
import { timingSafeEqual } from '$lib/server/csrf.js';

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
	if (isSetupComplete(locals.db)) {
		redirect(303, '/login');
	}
	return { csrf: locals.csrf, lodge: locals.lodge, locale: locals.locale };
}

/** @type {import('./$types').Actions} */
export const actions = {
	default: async ({ request, locals, cookies }) => {
		if (isSetupComplete(locals.db)) {
			redirect(303, '/login');
		}

		const form = await request.formData();
		const csrf = asString(form.get('csrf'));
		if (!timingSafeEqual(csrf, locals.csrf)) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}

		const lodgeName = asString(form.get('lodgeName'));
		const lodgeNumber = asString(form.get('lodgeNumber'));
		const obedience = asString(form.get('obedience'));
		const fullName = asString(form.get('fullName'));
		const gender = asString(form.get('gender')).toUpperCase();
		const birthDate = asString(form.get('birthDate'));
		const email = normalizeEmail(asString(form.get('email')));
		const password = asString(form.get('password'));
		const passwordConfirm = asString(form.get('passwordConfirm'));

		if (!lodgeName) {
			return fail(400, {
				errorKey: 'auth.lodgeNameRequired',
				error: t(locals.locale, 'auth.lodgeNameRequired')
			});
		}
		if (!fullName) {
			return fail(400, {
				errorKey: 'auth.adminNameRequired',
				error: t(locals.locale, 'auth.adminNameRequired')
			});
		}
		if (!Object.values(GENDERS).includes(gender)) {
			return fail(400, {
				errorKey: 'auth.genderRequired',
				error: t(locals.locale, 'auth.genderRequired')
			});
		}
		if (!birthDate || !isValidIsoDate(birthDate)) {
			return fail(400, {
				errorKey: 'auth.birthDateRequired',
				error: t(locals.locale, 'auth.birthDateRequired')
			});
		}
		if (!isValidEmail(email)) {
			return fail(400, {
				errorKey: 'auth.emailRequired',
				error: t(locals.locale, 'auth.emailRequired')
			});
		}
		const pwError = validatePasswordStrength(password);
		if (pwError) {
			return fail(400, {
				errorKey: 'auth.passwordMinLength',
				error: t(locals.locale, 'auth.passwordMinLength')
			});
		}
		if (password !== passwordConfirm) {
			return fail(400, {
				errorKey: 'auth.passwordMismatch',
				error: t(locals.locale, 'auth.passwordMismatch')
			});
		}

		const passwordHash = await hashPassword(password);
		const db = locals.db;

		const userId = transaction(db, () => {
			// Re-check inside the (synchronous) transaction: another request may have
			// finished setup while this one was hashing the password.
			if (isSetupComplete(db)) return null;
			// Start from the stored settings: locals.lodge carries terminology translated for the
			// request locale, which must not be persisted as the lodge's own wording.
			updateLodgeSettings(db, {
				...getLodgeSettings(db),
				name: lodgeName,
				number: lodgeNumber,
				obedience
			});
			const personId = insertPerson(db, {
				fullName,
				gender,
				birthDate,
				email,
				phone: null,
				status: PERSON_STATUS.ACTIVE
			});
			const id = insertUser(db, {
				personId,
				passwordHash,
				role: ROLES.ADMIN,
				mustChangePassword: true
			});
			markSetupComplete(db);
			recordAudit(db, {
				actorUserId: id,
				actorEmail: email,
				action: 'setup_complete',
				entityType: 'lodge',
				entityId: 1,
				summary: `First-run setup: lodge "${lodgeName}", admin ${email}`
			});
			return id;
		});

		if (userId === null) redirect(303, '/login');

		const session = createSession(db, userId);
		setSessionCookie(cookies, session.id, session.expiresAt);
		redirect(303, '/change-password');
	}
};
