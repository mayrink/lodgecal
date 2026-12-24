// Account-management form actions shared by the admin console, the brothers directory
// and the users page, so their rules (self-lockout guards, session eviction, duplicate
// email, audit) cannot drift apart. Each factory takes the i18n keys its page uses.
import { fail } from '@sveltejs/kit';
import { PERSON_STATUS, ROLES } from '$lib/constants.js';
import { t } from '$lib/i18n.js';
import { recordAudit } from '$lib/server/audit.js';
import { requireAdmin } from '$lib/server/auth.js';
import { csrfError } from '$lib/server/forms.js';
import { generateTemporaryPassword, hashPassword } from '$lib/server/passwords.js';
import { isEmailTaken, setPersonStatus, updatePerson } from '$lib/server/repos/people.js';
import { getUserById, setTemporaryPassword, setUserRole } from '$lib/server/repos/users.js';
import { deleteUserSessions } from '$lib/server/sessions.js';
import {
	asString,
	isValidEmail,
	isValidRole,
	normalizeEmail,
	validatePersonInput
} from '$lib/server/validation.js';

/**
 * @typedef {{
 *   notFound: string,
 *   invalidRole: string,
 *   emailRequired: string,
 *   cannotRemoveOwnAdmin: string,
 *   emailInUse: string,
 *   cannotSleepOwn: string,
 *   resetInactive: string
 * }} AccountErrorKeys
 */

const localized = (locals, status, key) =>
	fail(status, { errorKey: key, error: t(locals.locale, key) });

/**
 * Read the CSRF-checked form and the target account. Returns a failure response when
 * the token is bad or the account does not exist.
 */
async function loadTarget(event, keys) {
	const admin = requireAdmin(event.locals);
	const form = await event.request.formData();
	const csrf = csrfError(form, event.locals);
	if (csrf) return { failure: fail(403, { error: csrf }) };
	const userId = Number(asString(form.get('userId')));
	const user = getUserById(event.locals.db, userId);
	if (!user) return { failure: localized(event.locals, 404, keys.notFound) };
	return { admin, form, userId, user };
}

/** @param {AccountErrorKeys} keys */
export function updateAccountAction(keys) {
	return async (event) => {
		const { locals } = event;
		const target = await loadTarget(event, keys);
		if (target.failure) return target.failure;
		const { admin, form, userId, user } = target;

		const role = asString(form.get('role')).toUpperCase() || user.role;
		if (!isValidRole(role)) return localized(locals, 400, keys.invalidRole);

		const parsed = validatePersonInput({
			fullName: form.get('fullName'),
			gender: form.get('gender') || 'MALE',
			birthDate: form.get('birthDate'),
			email: form.get('email'),
			phone: form.get('phone'),
			status: asString(form.get('status')) || user.person_status
		});
		if (!parsed.ok) return fail(400, { error: parsed.error });
		if (!parsed.value.email || !isValidEmail(parsed.value.email)) {
			return localized(locals, 400, keys.emailRequired);
		}
		parsed.value.email = normalizeEmail(parsed.value.email);

		if (
			user.id === admin.id &&
			(role !== ROLES.ADMIN || parsed.value.status !== PERSON_STATUS.ACTIVE)
		) {
			return localized(locals, 400, keys.cannotRemoveOwnAdmin);
		}
		if (isEmailTaken(locals.db, parsed.value.email, user.person_id)) {
			return localized(locals, 400, keys.emailInUse);
		}

		locals.db.transaction(() => {
			updatePerson(locals.db, user.person_id, parsed.value);
			setUserRole(locals.db, userId, role);
		})();
		if (parsed.value.status !== PERSON_STATUS.ACTIVE) deleteUserSessions(locals.db, userId);
		recordAudit(locals.db, {
			actorUserId: admin.id,
			actorEmail: locals.person?.email,
			action: 'user_update',
			entityType: 'user',
			entityId: userId,
			summary: `Updated account for ${parsed.value.email}`
		});
		return { saved: true };
	};
}

/** @param {AccountErrorKeys} keys */
export function toggleSleepAction(keys) {
	return async (event) => {
		const { locals } = event;
		const target = await loadTarget(event, keys);
		if (target.failure) return target.failure;
		const { admin, userId, user } = target;

		if (user.id === admin.id && user.person_status === PERSON_STATUS.ACTIVE) {
			return localized(locals, 400, keys.cannotSleepOwn);
		}
		const nextStatus =
			user.person_status === PERSON_STATUS.ACTIVE ? PERSON_STATUS.INACTIVE : PERSON_STATUS.ACTIVE;
		setPersonStatus(locals.db, user.person_id, nextStatus);
		if (nextStatus !== PERSON_STATUS.ACTIVE) deleteUserSessions(locals.db, userId);
		recordAudit(locals.db, {
			actorUserId: admin.id,
			actorEmail: locals.person?.email,
			action: nextStatus === PERSON_STATUS.ACTIVE ? 'user_reactivate' : 'user_archive',
			entityType: 'user',
			entityId: userId,
			summary: `Set ${user.email} status to ${nextStatus}`
		});
		return { saved: true };
	};
}

/** @param {Pick<AccountErrorKeys, 'notFound'>} keys */
export function resetPasswordAction(keys) {
	return async (event) => {
		const { locals } = event;
		const target = await loadTarget(event, keys);
		if (target.failure) return target.failure;
		const { admin, userId, user } = target;
		// Only active members can sign in, so a password for anyone else is useless.
		if (user.person_status !== PERSON_STATUS.ACTIVE) {
			return localized(locals, 400, keys.resetInactive);
		}

		const temp = generateTemporaryPassword(locals.locale);
		const passwordHash = await hashPassword(temp);
		setTemporaryPassword(locals.db, userId, passwordHash);
		deleteUserSessions(locals.db, userId);
		recordAudit(locals.db, {
			actorUserId: admin.id,
			actorEmail: locals.person?.email,
			action: 'user_password_reset',
			entityType: 'user',
			entityId: userId,
			summary: `Temporary password issued for ${user.email}`
		});
		return { saved: true, generatedPassword: temp, newUserEmail: user.email };
	};
}
