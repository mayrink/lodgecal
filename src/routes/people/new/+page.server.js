import { t } from '$lib/i18n.js';
import { fail, redirect } from '@sveltejs/kit';
import { PERSON_STATUS, RELATIONSHIPS } from '$lib/constants.js';
import { recordAudit, summarizeChange } from '$lib/server/audit.js';
import { requireAdmin } from '$lib/server/auth.js';
import { csrfError } from '$lib/server/forms.js';
import {
	insertHouseholdPerson,
	insertPerson,
	isEmailTaken,
	listHouseholdHeads
} from '$lib/server/repos/people.js';
import { asString, validatePersonInput } from '$lib/server/validation.js';

/** @type {import('./$types').PageServerLoad} */
export function load({ locals }) {
	requireAdmin(locals);
	return { csrf: locals.csrf, heads: listHouseholdHeads(locals.db) };
}

/** @type {import('./$types').Actions} */
export const actions = {
	default: async ({ request, locals }) => {
		const admin = requireAdmin(locals);
		const form = await request.formData();
		const csrf = csrfError(form, locals);
		if (csrf) return fail(403, { error: csrf });

		const parsed = validatePersonInput({
			fullName: form.get('fullName'),
			gender: form.get('gender'),
			birthDate: form.get('birthDate'),
			email: form.get('email'),
			phone: form.get('phone'),
			status: PERSON_STATUS.ACTIVE
		});
		if (!parsed.ok) return fail(400, { error: t(locals.locale, parsed.key) });

		if (isEmailTaken(locals.db, parsed.value.email)) {
			return fail(400, { error: t(locals.locale, 'admin.errors.emailInUse') });
		}
		const attachUserId = Number(asString(form.get('householdUserId')));
		const relationship = asString(form.get('relationship')).toUpperCase();
		let id;
		if (
			attachUserId &&
			(relationship === RELATIONSHIPS.SPOUSE || relationship === RELATIONSHIPS.CHILD)
		) {
			const created = insertHouseholdPerson(locals.db, attachUserId, parsed.value, relationship);
			if (!created.ok) return fail(400, { error: t(locals.locale, created.key) });
			id = created.personId;
		} else {
			id = insertPerson(locals.db, parsed.value);
		}
		recordAudit(locals.db, {
			actorUserId: admin.id,
			actorEmail: locals.person?.email,
			action: 'person_create',
			entityType: 'person',
			entityId: id,
			summary: summarizeChange({}, parsed.value)
		});
		redirect(303, `/people/${id}`);
	}
};
