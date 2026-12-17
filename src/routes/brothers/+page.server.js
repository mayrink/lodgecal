import { fail } from '@sveltejs/kit';
import { formatDayMonthLong } from '$lib/dates.js';
import { honorificName } from '$lib/display.js';
import { t } from '$lib/i18n.js';
import { toggleSleepAction, updateAccountAction } from '$lib/server/account-actions.js';
import { recordAudit } from '$lib/server/audit.js';
import { requireAdmin, requireUser } from '$lib/server/auth.js';
import { csrfError } from '$lib/server/forms.js';
import { listBrothersDirectory } from '$lib/server/repos/people.js';
import { getUserById, purgeBrotherAndFamily } from '$lib/server/repos/users.js';
import { asString } from '$lib/server/validation.js';

const BROTHERS_KEYS = {
	notFound: 'brothers.notFound',
	invalidRole: 'brothers.invalidRole',
	emailRequired: 'brothers.emailRequired',
	cannotRemoveOwnAdmin: 'brothers.cannotRemoveOwnAdmin',
	emailInUse: 'brothers.emailInUse',
	cannotSleepOwn: 'brothers.cannotSleepOwn'
};

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
	const user = requireUser(locals);
	const isAdmin = user.role === 'ADMIN';
	const terminology = locals.lodge?.terminology ?? {};
	const raw = listBrothersDirectory(locals.db, { includeInactive: isAdmin });

	const brothers = raw.map((row) => ({
		id: row.person_id,
		userId: row.user_id,
		name: honorificName(row, terminology),
		fullName: row.full_name,
		gender: row.gender,
		birthDate: row.birth_date,
		birthMonthDay: (row.birth_date || '').slice(5),
		birthday: formatDayMonthLong(row.birth_date, locals.locale),
		phone: row.phone || '',
		email: row.email || '',
		role: isAdmin ? row.role : undefined,
		status: isAdmin ? row.status : 'ACTIVE',
		familyCount: isAdmin ? Number(row.family_count ?? 0) : 0,
		you: row.person_id === user.personId,
		sleeping: isAdmin ? row.status !== 'ACTIVE' : false,
		statusLabel:
			isAdmin && row.status !== 'ACTIVE'
				? row.status === 'DEPARTED'
					? t(locals.locale, 'brothers.departed')
					: t(locals.locale, 'brothers.sleeping')
				: null
	}));

	return {
		csrf: locals.csrf,
		isAdmin,
		brothers,
		locale: locals.locale
	};
}

/** @type {import('./$types').Actions} */
export const actions = {
	updateBrother: updateAccountAction(BROTHERS_KEYS),
	toggleSleep: toggleSleepAction(BROTHERS_KEYS),

	deleteBrother: async ({ request, locals }) => {
		const admin = requireAdmin(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) {
			return fail(403, {
				errorKey: 'auth.invalidCsrf',
				error: t(locals.locale, 'auth.invalidCsrf')
			});
		}
		const userId = Number(asString(form.get('userId')));
		const typedName = asString(form.get('confirmName'));
		const user = getUserById(locals.db, userId);
		if (!user) {
			return fail(404, {
				errorKey: 'brothers.notFound',
				error: t(locals.locale, 'brothers.notFound')
			});
		}
		if (user.id === admin.id) {
			return fail(400, {
				errorKey: 'brothers.cannotDeleteOwn',
				error: t(locals.locale, 'brothers.cannotDeleteOwn')
			});
		}
		const terminology = locals.lodge?.terminology ?? {};
		const expectedDisplay = honorificName(user, terminology);
		if (typedName !== expectedDisplay && typedName !== user.full_name) {
			return fail(400, {
				errorKey: 'brothers.nameMismatch',
				error: t(locals.locale, 'brothers.nameMismatch')
			});
		}
		const result = purgeBrotherAndFamily(locals.db, userId);
		recordAudit(locals.db, {
			actorUserId: admin.id,
			actorEmail: locals.person?.email,
			action: 'user_purge',
			entityType: 'user',
			entityId: userId,
			summary: `Purged ${user.full_name} (${user.email}) and household (${result?.deletedPeopleCount ?? 1} records)`
		});
		return { saved: true };
	}
};
